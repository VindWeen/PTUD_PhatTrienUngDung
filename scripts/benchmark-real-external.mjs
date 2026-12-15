import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { Pool, getDbPoolConfig } from '../backend/src/config/database.js';
import { validateFile } from '../backend/src/modules/files.js';
import { extractCertificateInfo } from '../backend/src/modules/vision.js';
import { extractSourceText } from '../backend/src/modules/regulationSources.js';

const dir = path.resolve('Demo_Files/04_MauThucTe_BenNgoai');
const manifestPath = path.join(dir, 'sources_manifest.json');
const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));

// Classify each file by its real-world document category (ground truth from filename/official source)
function getDocBucket(file) {
  if (/QuyDinh|DiemRenLuyen|03_QD_SangKien_HCMUE|30_QD_LDTT_HaiPhong/.test(file)) {
    return 'NOISE_NON_CERT'; // Quy định / Tờ trình (không phải quyết định khen thưởng)
  }
  if (/25_QD_LDTT|27_QD_LDTT|28_QD_LDTT|33_QD_LDTT/.test(file)) {
    return 'COLLECTIVE_ONLY'; // Quyết định khen Tập thể LĐTT
  }
  return 'AWARD_DECISION'; // Quyết định khen thưởng có cá nhân (hoặc cá nhân & tập thể)
}

const pool = new Pool(getDbPoolConfig());
const catalogs = (await pool.query('SELECT id, code, name FROM app.achievement_types WHERE is_active=1')).rows;
await pool.end();

const catalogMap = new Map(catalogs.map((c) => [String(c.code).toUpperCase(), c.name]));

const manifestByFile = new Map((manifest.files || []).map((f) => [f.file, f]));
const actualPdfFiles = (await fs.readdir(dir))
  .filter((name) => name.toLowerCase().endsWith('.pdf'))
  .sort();

console.log(`Loaded ${catalogs.length} active catalogs. Benchmarking ${actualPdfFiles.length} real external PDFs found in folder...`);

const seenHashes = new Map();
const results = [];

for (let i = 0; i < actualPdfFiles.length; i++) {
  const fileName = actualPdfFiles[i];
  const filePath = path.join(dir, fileName);
  const buffer = await fs.readFile(filePath);
  const entry = {
    file: fileName,
    sizeKB: Number((buffer.length / 1024).toFixed(1)),
    sourceUrl: manifestByFile.get(fileName)?.sourceUrl || null,
  };
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  const duplicateOf = seenHashes.get(sha256) || null;
  if (!duplicateOf) seenHashes.set(sha256, entry.file);

  const val = validateFile({ buffer, mimetype: 'application/pdf', originalname: entry.file, size: buffer.length });

  let textLen = 0;
  let pdfText = '';
  try {
    pdfText = (await extractSourceText(buffer, 'application/pdf')) || '';
    textLen = pdfText.trim().length;
  } catch {
    pdfText = '';
    textLen = 0;
  }

  const pdfKind = textLen >= 50 ? 'TEXT_PDF' : 'SCAN_PDF';
  const bucket = getDocBucket(entry.file);

  if (duplicateOf) {
    console.log(`[${i + 1}/${actualPdfFiles.length}] ${entry.file} -> DUPLICATE_SHA256 of ${duplicateOf}`);
    results.push({
      file: entry.file,
      sizeKB: entry.sizeKB,
      bucket,
      pdfKind,
      textLen,
      valid: val.valid,
      duplicateOf,
      skippedByDedupe: true,
    });
    continue;
  }

  const t0 = Date.now();
  const res = await extractCertificateInfo({
    buffer,
    mimetype: 'application/pdf',
    originalname: entry.file,
    catalogs,
    ownerFullName: '',
  });
  const durationMs = Date.now() - t0;

  const d = res.data || null;
  const matchedCode = d?.matchedTypeCode ? String(d.matchedTypeCode).toUpperCase() : null;
  const matchedName = matchedCode ? (catalogMap.get(matchedCode) || null) : null;

  // Grounding checks for TEXT_PDF (does extracted decisionNumber / year actually appear in raw PDF text?)
  const normText = pdfText.replace(/\s+/g, ' ').toLowerCase();
  const decNumRaw = d?.decisionNumber ? String(d.decisionNumber).trim() : '';
  const decDigits = decNumRaw.match(/\d+/)?.[0] || '';
  const decisionGrounded = decDigits ? normText.includes(decDigits) : null;
  const yearGrounded = d?.recognitionYear ? normText.includes(String(d.recognitionYear)) : null;

  const statusTag = res.fallback
    ? 'FALLBACK_MANUAL'
    : (matchedName ? `EXTRACTED(${matchedCode})` : 'EXTRACTED(UNCLASSIFIED)');

  console.log(
    `[${i + 1}/${actualPdfFiles.length}] ${entry.file} | ${bucket} | ${pdfKind}(${textLen}c) | ${statusTag} | ${durationMs}ms | title="${d?.title || ''}" | dec="${decNumRaw}" | conf=${d?.confidence || '-'}`
  );

  results.push({
    file: entry.file,
    sizeKB: entry.sizeKB,
    sourceUrl: entry.sourceUrl,
    bucket,
    pdfKind,
    textLen,
    valid: val.valid,
    duplicateOf: null,
    skippedByDedupe: false,
    durationMs,
    fallback: Boolean(res.fallback),
    message: res.message,
    extracted: d,
    matchedCodeValid: Boolean(matchedName),
    matchedCatalogName: matchedName,
    grounding: pdfKind === 'TEXT_PDF' ? { decisionGrounded, yearGrounded } : null,
  });
}

// Compute summary statistics
const uniqueFiles = results.filter((r) => !r.skippedByDedupe);
const duplicatesCaught = results.filter((r) => r.skippedByDedupe);
const textPdfs = uniqueFiles.filter((r) => r.pdfKind === 'TEXT_PDF');
const scanPdfs = uniqueFiles.filter((r) => r.pdfKind === 'SCAN_PDF');

const extractedAll = uniqueFiles.filter((r) => !r.fallback && r.extracted);
const fallbackAll = uniqueFiles.filter((r) => r.fallback);

const extractedText = textPdfs.filter((r) => !r.fallback && r.extracted);
const extractedScan = scanPdfs.filter((r) => !r.fallback && r.extracted);

const byBucket = {};
for (const b of ['AWARD_DECISION', 'COLLECTIVE_ONLY', 'NOISE_NON_CERT']) {
  const items = uniqueFiles.filter((r) => r.bucket === b);
  const itemsText = items.filter((r) => r.pdfKind === 'TEXT_PDF');
  const itemsExtracted = items.filter((r) => !r.fallback && r.extracted);
  const itemsClassified = itemsExtracted.filter((r) => r.matchedCodeValid);
  byBucket[b] = {
    total: items.length,
    textPdfs: itemsText.length,
    scanPdfs: items.length - itemsText.length,
    extracted: itemsExtracted.length,
    fallback: items.length - itemsExtracted.length,
    classifiedToCatalog: itemsClassified.length,
    unclassified: itemsExtracted.length - itemsClassified.length,
  };
}

const groundingDecChecks = extractedText.filter((r) => r.grounding?.decisionGrounded !== null);
const groundingDecPass = groundingDecChecks.filter((r) => r.grounding?.decisionGrounded === true);
const groundingYearChecks = extractedText.filter((r) => r.grounding?.yearGrounded !== null);
const groundingYearPass = groundingYearChecks.filter((r) => r.grounding?.yearGrounded === true);

const avgLatencyMs = extractedAll.length
  ? Math.round(extractedAll.reduce((s, r) => s + r.durationMs, 0) / extractedAll.length)
  : 0;

const summary = {
  timestamp: new Date().toISOString(),
  totalFilesInFolder: results.length,
  uniqueFilesTested: uniqueFiles.length,
  duplicatesCaughtBySha256: duplicatesCaught.length,
  pdfBreakdown: {
    textPdfs: textPdfs.length,
    scanPdfs: scanPdfs.length,
  },
  overallExtraction: {
    extracted: extractedAll.length,
    fallbackToManual: fallbackAll.length,
    extractionRateAllPct: Number(((extractedAll.length / uniqueFiles.length) * 100).toFixed(1)),
    extractionRateTextPdfPct: textPdfs.length ? Number(((extractedText.length / textPdfs.length) * 100).toFixed(1)) : 0,
    extractionRateScanPdfPct: scanPdfs.length ? Number(((extractedScan.length / scanPdfs.length) * 100).toFixed(1)) : 0,
    avgLatencyMs,
  },
  groundingOnTextPdfs: {
    decisionNumberChecked: groundingDecChecks.length,
    decisionNumberGrounded: groundingDecPass.length,
    decisionNumberGroundedPct: groundingDecChecks.length ? Number(((groundingDecPass.length / groundingDecChecks.length) * 100).toFixed(1)) : 0,
    yearChecked: groundingYearChecks.length,
    yearGrounded: groundingYearPass.length,
    yearGroundedPct: groundingYearChecks.length ? Number(((groundingYearPass.length / groundingYearChecks.length) * 100).toFixed(1)) : 0,
  },
  byBucket,
};

await fs.mkdir(path.resolve('output'), { recursive: true });
const outPath = path.resolve('output/real_external_benchmark_report.json');
await fs.writeFile(outPath, JSON.stringify({ summary, results }, null, 2), 'utf8');

console.log('\n=== SUMMARY ===');
console.log(JSON.stringify(summary, null, 2));
console.log(`\nSaved full report to ${outPath}`);
