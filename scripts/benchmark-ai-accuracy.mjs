import fs from 'node:fs/promises';
import path from 'node:path';
import { Pool, getDbPoolConfig } from '../backend/src/config/database.js';
import { validateFile } from '../backend/src/modules/files.js';
import { extractCertificateInfo } from '../backend/src/modules/vision.js';
import { enrichAchievementAttributes } from '../backend/src/modules/ingestionRoutes.js';
import { extractSourceText, proposeMultiAwardRegulation, validateSource } from '../backend/src/modules/regulationSources.js';
import { evaluateVersion, ruleSchema } from '../backend/src/modules/intelligenceEvaluator.js';

const norm = (s) => String(s || '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/đ/gi, 'd')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

const containsNorm = (actual, expected) => {
  const a = norm(actual);
  const e = norm(expected);
  return Boolean(e && a.includes(e));
};

// Load DB catalogs & 3 official university regulations for realistic testing
const pool = new Pool(getDbPoolConfig());
const catalogs = (await pool.query('SELECT id, code, name FROM app.achievement_types WHERE is_active=1')).rows;

const officialRegs = [];
for (const code of ['QC-CSTDCS-2026', 'QC-CSTDBT-2026', 'QC-BKBT-2026']) {
  const ver = (await pool.query(`
    SELECT TOP(1) v.*, r.code, r.name
    FROM app.regulations r
    JOIN app.regulation_versions v ON v.regulation_id = r.id
    WHERE r.code = $1 AND v.publication_status = 'PUBLISHED'
    ORDER BY v.id DESC
  `, [code])).rows[0];
  if (!ver) continue;
  const groups = (await pool.query('SELECT * FROM app.criterion_groups WHERE regulation_version_id=$1 ORDER BY sort_order', [ver.id])).rows;
  const criteria = (await pool.query('SELECT * FROM app.criteria WHERE regulation_version_id=$1 ORDER BY sort_order', [ver.id])).rows;
  officialRegs.push({
    code,
    name: ver.name,
    version: {
      ...ver,
      applicability: JSON.parse(ver.applicability_json || '{}'),
      aggregation: JSON.parse(ver.aggregation_json || '{}'),
    },
    groups,
    criteria: criteria.map((c) => ({ ...c, rule: JSON.parse(c.rule_json || '{}') })),
  });
}
await pool.end();

function resolveTypeId(data) {
  if (data?.matchedTypeCode) {
    const byCode = catalogs.find((c) => String(c.code).toUpperCase() === String(data.matchedTypeCode).toUpperCase());
    if (byCode) return byCode.id;
  }
  return null;
}

// =========================================================================
// DATASET 1: 22 Certificates (12 new multi-format + 10 original PNGs) + 2 Duplicates
// =========================================================================
const newDir = path.resolve('Demo_Files/01_HoSo_DaDinhDang_TaTranVinhQuang');
const newGT = JSON.parse(await fs.readFile(path.join(newDir, 'ground_truth.json'), 'utf8'));
const oldDir = path.resolve('Demo_Files/01_ThanhTich_AI');

const oldDataset = [
  { file: '01_LaoDongTienTien_2026.png', format: 'PNG', expected: { titleContains: 'Lao động tiên tiến', year: '2026', kind: 'lao-dong-tien-tien' } },
  { file: '02_HoanThanhXuatSacNhiemVu_2026.png', format: 'PNG', expected: { titleContains: 'Hoàn thành xuất sắc', year: '2026', kind: 'xuat-sac' } },
  { file: '03_SangKien_HocLieuSo_CapCoSo_2026.png', format: 'PNG', expected: { titleContains: 'Sáng kiến', year: '2026', kind: 'sang-kien', hasRecognitionDoc: true } },
  { file: '04_DeTaiKHCN_ChuNhiem_CapTinh_2026.png', format: 'PNG', expected: { titleContains: 'đề tài', year: '2026', kind: 'nghiem-thu', role: 'CHU_NHIEM', recognitionScope: 'PROVINCE' } },
  { file: '05_ChienSiThiDuaCoSo_2024.png', format: 'PNG', expected: { titleContains: 'Chiến sĩ thi đua', year: '2024', kind: 'cstd' } },
  { file: '06_ChienSiThiDuaCoSo_2025.png', format: 'PNG', expected: { titleContains: 'Chiến sĩ thi đua', year: '2025', kind: 'cstd' } },
  { file: '07_ChienSiThiDuaCoSo_2026.png', format: 'PNG', expected: { titleContains: 'Chiến sĩ thi đua', year: '2026', kind: 'cstd' } },
  { file: '08_BaiBaoKhoaHoc_HoiNghiQuocTe_2026.png', format: 'PNG', expected: { titleContains: 'bài báo', year: '2026', kind: 'cong-bo' } },
  { file: '09_GiaiNhat_NCKH_CapTruong_2026.png', format: 'PNG', expected: { titleContains: 'Nghiên cứu', year: '2026' } },
  { file: '10_BangKhen_HoatDongCongDong_CapTinh_2026.png', format: 'PNG', expected: { titleContains: 'cộng đồng', year: '2026' } },
];

const certTasks = [
  ...newGT.files.filter((f) => !f.duplicateOf).map((f) => ({
    group: 'new_multiformat',
    dir: newDir,
    owner: 'Tạ Trần Vinh Quang',
    ...f,
  })),
  ...oldDataset.map((f) => ({
    group: 'old_png',
    dir: oldDir,
    owner: 'Nguyễn Minh An',
    ...f,
  })),
];

console.log(`=== BENCHMARK STAGE 1: Extracting ${certTasks.length} certificates (PDF/DOCX/PNG/JPG) ===`);
const certResults = [];
const extractedNewAchievements = [];
const hashesByGroup = { new_multiformat: new Set(), old_png: new Set() };

let idx = 0;
async function certWorker() {
  while (idx < certTasks.length) {
    const task = certTasks[idx++];
    const fullPath = path.join(task.dir, task.file);
    const buffer = await fs.readFile(fullPath);
    const meta = validateFile({ originalname: task.file, buffer });
    hashesByGroup[task.group].add(meta.hash.toString('hex'));

    const t0 = Date.now();
    const res = await extractCertificateInfo({
      buffer,
      mimetype: meta.mime,
      originalname: task.file,
      catalogs,
      ownerFullName: task.owner,
    });
    const latencyMs = Date.now() - t0;

    const d = res.data || {};
    const typeId = resolveTypeId(d);
    const matchedType = catalogs.find((c) => c.id === typeId) || null;
    const achievedAt = /^\d{4}-\d{2}-\d{2}$/.test(String(d.issueDate || ''))
      ? d.issueDate
      : `${d.recognitionYear || ''}-01-01`;
    const attrs = enrichAchievementAttributes({ extracted: d, type: matchedType });

    const exp = task.expected;
    const checks = {};
    if (exp.titleContains) {
      checks.title = containsNorm(d.title, exp.titleContains) || (exp.titleContains === 'bài báo' && (containsNorm(d.title, 'paper') || containsNorm(d.title, 'bai bao') || containsNorm(d.title, 'khoa hoc')));
    }
    if (exp.achievedAt) {
      checks.date = String(d.issueDate || '').slice(0, 10) === exp.achievedAt;
    } else if (exp.year) {
      checks.date = String(d.issueDate || d.recognitionYear || '').includes(exp.year);
    }
    if (exp.issuerContains) {
      checks.issuer = containsNorm(d.issuer, exp.issuerContains);
    }
    if (exp.decisionNumber) {
      checks.decisionNumber = norm(d.decisionNumber || attrs.decision_number) === norm(exp.decisionNumber);
    }
    if (exp.kind) {
      checks.kind = attrs.kind === exp.kind;
    }
    if (exp.role) {
      checks.role = attrs.role === exp.role;
    }
    if (exp.recognitionScope) {
      checks.recognitionScope = attrs.recognition_scope === exp.recognitionScope;
    }
    if (exp.hasRecognitionDoc !== undefined) {
      checks.hasRecognitionDoc = Boolean(attrs.has_recognition_doc) === Boolean(exp.hasRecognitionDoc);
    }

    const totalChecks = Object.keys(checks).length;
    const passedChecks = Object.values(checks).filter(Boolean).length;

    certResults.push({
      file: task.file,
      group: task.group,
      format: task.format,
      latencyMs,
      fallback: Boolean(res.fallback),
      provider: res.provider || null,
      model: res.model || null,
      passedChecks,
      totalChecks,
      checks,
      extracted: { title: d.title, issueDate: d.issueDate, recognitionYear: d.recognitionYear, issuer: d.issuer, decisionNumber: d.decisionNumber, matchedTypeCode: d.matchedTypeCode, attrs },
    });

    if (task.group === 'new_multiformat' && !res.fallback) {
      extractedNewAchievements.push({
        id: extractedNewAchievements.length + 1,
        achievement_type_id: typeId,
        title: d.title || task.file,
        achieved_at: achievedAt,
        issuer: d.issuer || null,
        attributes: attrs,
      });
    }
    console.log(`  [${certResults.length}/${certTasks.length}] ${task.file} (${task.format}): ${passedChecks}/${totalChecks} fields OK (${(latencyMs / 1000).toFixed(1)}s)`);
  }
}

await Promise.all([certWorker(), certWorker(), certWorker()]);

// =========================================================================
// DATASET 2: SHA-256 Duplicate Detection (2 renamed duplicates)
// =========================================================================
const dupTests = [
  { group: 'new_multiformat', path: path.join(newDir, '13_TEST_TRUNG_LAP_BangKhen_DoiTen.jpg') },
  { group: 'old_png', path: path.join(oldDir, '11_TEST_TRUNG_LAP_DoiTenTuFile01.png') },
];
let dupDetected = 0;
for (const dt of dupTests) {
  const buf = await fs.readFile(dt.path);
  const meta = validateFile({ originalname: path.basename(dt.path), buffer: buf });
  if (hashesByGroup[dt.group].has(meta.hash.toString('hex'))) dupDetected++;
}

// =========================================================================
// DATASET 3: 6 Regulations (5 Demo + 1 real UEH SV5T PDF)
// =========================================================================
const regFiles = [
  path.resolve('Demo_Files/02_QuyChe_AI/01_QuyChe_GiangVienTieuBieu_LHU_2026.pdf'),
  path.resolve('Demo_Files/02_QuyChe_AI/02_QuyChe_KhenThuong_NCKH_CongBo_2026.pdf'),
  path.resolve('Demo_Files/02_QuyChe_AI/03_QuyChe_SangKien_ChuyenDoiSo_2026.pdf'),
  path.resolve('Demo_Files/02_QuyChe_AI/04_QuyChe_ThiDua_CapKhoa_CNTT_2026.pdf'),
  path.resolve('Demo_Files/02_QuyChe_AI/05_QuyChe_SinhVien_NCKH_Va_5Tot_2026.docx'),
  path.resolve('database/sqlserver/sources/ueh-sv5t-2025.pdf'),
];

console.log(`\n=== BENCHMARK STAGE 3: Extracting ${regFiles.length} regulations ===`);
const regResults = [];
for (let i = 0; i < regFiles.length; i++) {
  const fp = regFiles[i];
  const name = path.basename(fp);
  const buffer = await fs.readFile(fp);
  const meta = validateSource({ originalname: name, buffer });
  const t0 = Date.now();
  try {
    const text = await extractSourceText(buffer, meta.mime);
    const proposal = await proposeMultiAwardRegulation(text);
    const latencyMs = Date.now() - t0;

    let totalCriteria = 0;
    let groundedQuotes = 0;
    let validRules = 0;
    const normSource = norm(text);

    for (const award of proposal.awards) {
      for (const c of award.criteria) {
        totalCriteria++;
        if (c.quote && normSource.includes(norm(c.quote).slice(0, 40))) groundedQuotes++;
        if (ruleSchema.safeParse(c.rule).success) validRules++;
      }
    }

    regResults.push({
      file: name,
      format: path.extname(name).slice(1).toUpperCase(),
      textChars: text.length,
      latencyMs,
      ok: true,
      awardsCount: proposal.awards.length,
      totalCriteria,
      groundedQuotes,
      validRules,
      provider: proposal.provider,
      model: proposal.model,
    });
    console.log(`  [${i + 1}/${regFiles.length}] ${name}: ${proposal.awards.length} awards, ${totalCriteria} criteria (grounded ${groundedQuotes}/${totalCriteria}, valid rules ${validRules}/${totalCriteria}) in ${(latencyMs / 1000).toFixed(1)}s`);
  } catch (err) {
    regResults.push({
      file: name,
      format: path.extname(name).slice(1).toUpperCase(),
      latencyMs: Date.now() - t0,
      ok: false,
      error: err?.message || String(err),
    });
    console.log(`  [${i + 1}/${regFiles.length}] ${name}: FAILED — ${err?.message}`);
  }
}

// =========================================================================
// DATASET 4: End-to-End Rule Engine on AI-extracted 12 achievements vs 3 Official Regulations
// =========================================================================
console.log(`\n=== BENCHMARK STAGE 4: End-to-End Evaluation (AI-extracted 12 files -> Rule Engine) ===`);
// Expected conclusions for Tạ Trần Vinh Quang (LECTURER, has LĐTT 2026, Xuất sắc 2026, Sáng kiến BASE 2026, Đề tài KH&CN PROVINCE CHU_NHIEM 2026, CSTDCS 2024+2025+2026)
const expectedE2E = {
  'QC-CSTDCS-2026': { overall: 'MET', automatedMetCount: 5, automatedTotal: 5 },
  'QC-CSTDBT-2026': { overall: 'INSUFFICIENT_DATA', automatedMetCount: 2, automatedTotal: 2 }, // 2 automated MET + 1 manual review
  'QC-BKBT-2026': { overall: 'INSUFFICIENT_DATA', automatedMetCount: 1, automatedTotal: 1 }, // 1 automated MET + manual criteria
};

const e2eResults = [];
let e2eAutoTotal = 0;
let e2eAutoCorrect = 0;
let e2eOverallCorrect = 0;

for (const reg of officialRegs) {
  const evalOut = evaluateVersion(
    reg.version,
    reg.groups,
    reg.criteria,
    { person_type: 'LECTURER' },
    extractedNewAchievements,
    '2026-12-14',
  );
  const autoRows = evalOut.results.filter((r) => r.criterion?.coverage_status === 'AUTOMATED');
  const autoMet = autoRows.filter((r) => r.conclusion === 'MET').length;
  const exp = expectedE2E[reg.code];
  const overallMatch = evalOut.conclusion === exp.overall;
  if (overallMatch) e2eOverallCorrect++;
  e2eAutoTotal += exp.automatedTotal;
  e2eAutoCorrect += Math.min(autoMet, exp.automatedMetCount);

  e2eResults.push({
    code: reg.code,
    name: reg.name,
    actualOverall: evalOut.conclusion,
    expectedOverall: exp.overall,
    overallMatch,
    automatedMet: autoMet,
    expectedAutomatedMet: exp.automatedMetCount,
    automatedTotal: exp.automatedTotal,
  });
  console.log(`  ${reg.code}: overall=${evalOut.conclusion} (expected ${exp.overall}) | automated=${autoMet}/${exp.automatedTotal}`);
}

// =========================================================================
// AGGREGATE SUMMARY & WRITE REPORT
// =========================================================================
const totalFields = certResults.reduce((s, r) => s + r.totalChecks, 0);
const passedFields = certResults.reduce((s, r) => s + r.passedChecks, 0);
const fieldAccPct = Number(((passedFields / Math.max(1, totalFields)) * 100).toFixed(1));
const avgCertSec = Number((certResults.reduce((s, r) => s + r.latencyMs, 0) / Math.max(1, certResults.length) / 1000).toFixed(1));

const byFormat = {};
for (const r of certResults) {
  byFormat[r.format] ??= { files: 0, passed: 0, total: 0 };
  byFormat[r.format].files++;
  byFormat[r.format].passed += r.passedChecks;
  byFormat[r.format].total += r.totalChecks;
}
for (const fmt of Object.keys(byFormat)) {
  byFormat[fmt].pct = Number(((byFormat[fmt].passed / Math.max(1, byFormat[fmt].total)) * 100).toFixed(1));
}

const byField = {};
for (const r of certResults) {
  for (const [k, ok] of Object.entries(r.checks)) {
    byField[k] ??= { passed: 0, total: 0 };
    byField[k].total++;
    if (ok) byField[k].passed++;
  }
}
for (const k of Object.keys(byField)) {
  byField[k].pct = Number(((byField[k].passed / Math.max(1, byField[k].total)) * 100).toFixed(1));
}

const okRegs = regResults.filter((r) => r.ok);
const regTotalCrit = okRegs.reduce((s, r) => s + r.totalCriteria, 0);
const regGrounded = okRegs.reduce((s, r) => s + r.groundedQuotes, 0);
const regValidRules = okRegs.reduce((s, r) => s + r.validRules, 0);
const regTotalAwards = okRegs.reduce((s, r) => s + r.awardsCount, 0);

const report = {
  measuredAt: new Date().toISOString(),
  summary: {
    certificatesTested: certResults.length,
    totalFieldsEvaluated: totalFields,
    fieldsCorrect: passedFields,
    fieldAccuracyPct: fieldAccPct,
    avgCertLatencySec: avgCertSec,
    duplicatesTested: dupTests.length,
    duplicatesDetected: dupDetected,
    dedupeAccuracyPct: Number(((dupDetected / dupTests.length) * 100).toFixed(1)),
    regulationsTested: regResults.length,
    regulationsSucceeded: okRegs.length,
    totalAwardsExtracted: regTotalAwards,
    totalCriteriaExtracted: regTotalCrit,
    quoteGroundingPct: Number(((regGrounded / Math.max(1, regTotalCrit)) * 100).toFixed(1)),
    ruleSchemaValidityPct: Number(((regValidRules / Math.max(1, regTotalCrit)) * 100).toFixed(1)),
    e2eAutomatedCriteriaCorrect: e2eAutoCorrect,
    e2eAutomatedCriteriaTotal: e2eAutoTotal,
    e2eAutomatedAccuracyPct: Number(((e2eAutoCorrect / Math.max(1, e2eAutoTotal)) * 100).toFixed(1)),
    e2eOverallCorrect,
    e2eOverallTotal: e2eResults.length,
  },
  byFormat,
  byField,
  certResults,
  regResults,
  e2eResults,
};

await fs.mkdir(path.resolve('output'), { recursive: true });
await fs.writeFile(path.resolve('output/ai_benchmark_report.json'), JSON.stringify(report, null, 2), 'utf8');

console.log('\n=== FINAL BENCHMARK SUMMARY ===');
console.log(JSON.stringify(report.summary, null, 2));
console.log('By Format:', JSON.stringify(byFormat));
console.log('By Field:', JSON.stringify(byField));
