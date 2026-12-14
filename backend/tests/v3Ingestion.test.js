import test from 'node:test';
import assert from 'node:assert/strict';
import { extractCertificateInfo } from '../src/modules/vision.js';
import { proposeMultiAwardRegulation } from '../src/modules/regulationSources.js';
import { enrichAchievementAttributes } from '../src/modules/ingestionRoutes.js';
import { evaluateRule } from '../src/modules/intelligenceEvaluator.js';

test('extractCertificateInfo uses catalogs & ownerFullName and parses matchedTypeCode/tags/confidence', async (t) => {
  const prevKey = process.env.DEEPSEEK_API_KEY;
  process.env.DEEPSEEK_API_KEY = 'sk-v3-vision';
  let capturedBody;
  t.mock.method(globalThis, 'fetch', async (_url, init) => {
    capturedBody = JSON.parse(init.body);
    return Response.json({
      model: 'deepseek-flash',
      choices: [{
        message: {
          content: JSON.stringify({
            title: 'Sinh viên 5 tốt cấp Trường',
            recognitionYear: 2026,
            issueDate: '2026-06-01',
            issuer: 'Ban Chấp hành Hội Sinh viên',
            decisionNumber: '99/QĐ-HSV',
            category: 'COMMUNITY_SERVICE',
            matchedTypeCode: 'SV5T_TINH_NGUYEN',
            tags: ['sv5t', 'tinh-nguyen', '2026'],
            confidence: 'HIGH',
          }),
        },
      }],
    });
  });

  try {
    const result = await extractCertificateInfo({
      buffer: Buffer.from('png-bytes'),
      mimetype: 'image/png',
      originalname: 'sv5t.png',
      catalogs: [{ code: 'SV5T_TINH_NGUYEN', name: 'Tình nguyện tốt' }],
      ownerFullName: 'Nguyễn Văn A',
    });

    assert.equal(result.fallback, false);
    assert.equal(result.data.matchedTypeCode, 'SV5T_TINH_NGUYEN');
    assert.deepEqual(result.data.tags, ['sv5t', 'tinh-nguyen', '2026']);
    assert.equal(result.data.confidence, 'HIGH');
    const promptText = capturedBody.messages[0].content[0].text;
    assert.match(promptText, /SV5T_TINH_NGUYEN/);
    assert.match(promptText, /Nguyễn Văn A/);
  } finally {
    if (prevKey === undefined) delete process.env.DEEPSEEK_API_KEY;
    else process.env.DEEPSEEK_API_KEY = prevKey;
  }
});

test('proposeMultiAwardRegulation splits 1 regulation into multiple awards and rejects hallucinated quotes', async () => {
  const sourceText = [
    'Điều 1. Danh hiệu Lao động tiên tiến yêu cầu hoàn thành tốt nhiệm vụ được giao.',
    'Điều 2. Danh hiệu Chiến sĩ thi đua cơ sở yêu cầu có ít nhất 1 sáng kiến cấp cơ sở.',
  ].join('\n');

  const provider = {
    isPool: false,
    name: 'deepseek',
    async complete(args) {
      assert.equal(args.reasoningEffort, 'low');
      assert.deepEqual(args.thinking, { type: 'enabled' });
      return {
        provider: 'deepseek',
        model: 'deepseek-flash',
        content: JSON.stringify({
          awards: [
            {
              award_code: 'LDTT',
              award_title: 'Lao động tiên tiến',
              description: 'Danh hiệu cơ bản',
              applicability: { person_types: ['OTHER'] },
              criteria: [{
                code: 'C1',
                title: 'Hoàn thành nhiệm vụ',
                source_reference: 'Điều 1',
                source_quote: 'hoàn thành tốt nhiệm vụ được giao.',
                rule: { type: 'count', filters: [], target: 1, comparator: 'gte', measure_unit: 'danh hiệu' },
                is_required: true,
                is_exclusion: false,
              }],
              manual_review: [],
              unsupported: [],
            },
            {
              award_code: 'CSTD_CS',
              award_title: 'Chiến sĩ thi đua cơ sở',
              description: 'Danh hiệu nâng cao',
              applicability: { person_types: ['OTHER'] },
              criteria: [{
                code: 'C1',
                title: 'Sáng kiến cấp cơ sở',
                source_reference: 'Điều 2',
                source_quote: 'có ít nhất 1 sáng kiến cấp cơ sở.',
                rule: { type: 'count', filters: [], target: 1, comparator: 'gte', measure_unit: 'sáng kiến' },
                is_required: true,
                is_exclusion: false,
              }],
              manual_review: [],
              unsupported: [],
            },
          ],
        }),
      };
    },
  };

  const split = await proposeMultiAwardRegulation(sourceText, { provider });
  assert.equal(split.awards.length, 2);
  assert.equal(split.awards[0].award_code, 'LDTT');
  assert.equal(split.awards[1].award_code, 'CSTD_CS');

  const badProvider = {
    isPool: false,
    name: 'deepseek',
    async complete() {
      return {
        provider: 'deepseek',
        model: 'deepseek-flash',
        content: JSON.stringify({
          awards: [{
            award_code: 'FAKE',
            award_title: 'Danh hiệu ảo',
            criteria: [{
              code: 'C1',
              title: 'Tiêu chí bịa',
              source_reference: 'Điều 99',
              source_quote: 'Câu trích dẫn không hề tồn tại trong văn bản.',
              rule: { type: 'count', filters: [], target: 1, comparator: 'gte', measure_unit: 'mục' },
              is_required: true,
              is_exclusion: false,
            }],
          }],
        }),
      };
    },
  };
  await assert.rejects(proposeMultiAwardRegulation(sourceText, { provider: badProvider }), /căn cứ/);

  const normalizeProvider = {
    isPool: false,
    name: 'deepseek',
    async complete() {
      return {
        provider: 'deepseek',
        model: 'deepseek-flash',
        content: JSON.stringify({
          awards: [{
            award_code: 'GIANG_DAY',
            award_title: 'Hoàn thành xuất sắc giảng dạy',
            extra_ignored_field: true,
            criteria: [{
              code: 'C1',
              title: 'Định mức giờ giảng',
              source_reference: 'Điều 1',
              source_quote: 'Hoàn thành tốt nhiệm vụ được giao.',
              rule: { type: 'sum', field: 'teaching_periods', target: '270', comparator: 'gte', measure_unit: 'tiết' },
            }],
          }],
        }),
      };
    },
  };
  const normalized = await proposeMultiAwardRegulation('Hoàn thành tốt nhiệm vụ được giao.', { provider: normalizeProvider });
  assert.equal(normalized.awards[0].criteria[0].rule.field, 'attributes.teaching_periods');
  assert.equal(normalized.awards[0].criteria[0].rule.target, 270);
});

test('enrichAchievementAttributes populates kind, enum role, recognition_scope, and has_recognition_doc', () => {
  const ldtt = enrichAchievementAttributes({
    extracted: { title: 'Danh hiệu Lao động tiên tiến năm 2026', decisionNumber: '501/QĐ-ĐHLH' },
    type: { code: 'DEMO-TDKT-lao-dong-tien-tien', name: 'Lao động tiên tiến' },
  });
  assert.equal(ldtt.kind, 'lao-dong-tien-tien');
  assert.equal(ldtt.decision_number, '501/QĐ-ĐHLH');

  const xuatSac = enrichAchievementAttributes({
    extracted: { title: 'Hoàn thành xuất sắc nhiệm vụ năm học 2025 - 2026', decisionNumber: '512/QĐ-ĐHLH' },
    type: { code: 'DEMO-TDKT-xuat-sac', name: 'Đánh giá nhiệm vụ' },
  });
  assert.equal(xuatSac.kind, 'xuat-sac');

  const sangKien = enrichAchievementAttributes({
    extracted: { title: 'Công nhận sáng kiến cải tiến học liệu số', decisionNumber: '319/QĐ-ĐHLH', role: 'Tác giả' },
    type: { code: 'DEMO-TDKT-sang-kien', name: 'Sáng kiến' },
  });
  assert.equal(sangKien.kind, 'sang-kien');
  assert.equal(sangKien.recognition_scope, 'BASE');
  assert.equal(sangKien.has_recognition_doc, true);

  const nghiemThu = enrichAchievementAttributes({
    extracted: {
      title: 'Nghiệm thu đề tài KH&CN cấp tỉnh',
      decisionNumber: '142/QĐ-SKHCN',
      role: 'Chủ nhiệm đề tài',
      tags: ['nghiệm thu đề tài', 'cấp tỉnh'],
    },
    type: { code: 'DEMO-TDKT-nghiem-thu', name: 'Nghiệm thu đề tài' },
  });
  assert.equal(nghiemThu.kind, 'nghiem-thu');
  assert.equal(nghiemThu.role, 'CHU_NHIEM');
  assert.equal(nghiemThu.recognition_scope, 'PROVINCE');
  assert.equal(nghiemThu.has_recognition_doc, true);

  const cstd = enrichAchievementAttributes({
    extracted: {
      title: 'Danh hiệu Chiến sĩ thi đua cơ sở năm 2026',
      decisionNumber: '645/QĐ-ĐHLH',
      tags: ['chiến sĩ thi đua', 'lao động tiên tiến', 'sáng kiến chuyển đổi số'],
    },
    type: { code: 'DEMO-TDKT-cstd', name: 'Chiến sĩ thi đua' },
  });
  assert.equal(cstd.kind, 'cstd');
  assert.equal(cstd.recognition_scope, undefined);
});

test('proposeMultiAwardRegulation converts title eq/in filters to contains OR rules and strips level issuer filters', async () => {
  const sourceText = [
    'Điều 2. Danh hiệu Giảng viên Xuất sắc Khoa CNTT yêu cầu đạt Chiến sĩ thi đua cơ sở năm 2026 hoặc Hoàn thành xuất sắc nhiệm vụ.',
    'Điều 3. Khen thưởng đóng góp cộng đồng từ cấp Trường hoặc cấp Tỉnh trở lên.',
  ].join('\n');

  const provider = {
    isPool: false,
    name: 'deepseek',
    async complete() {
      return {
        provider: 'deepseek',
        model: 'deepseek-flash',
        content: JSON.stringify({
          awards: [{
            award_code: 'GV_XS_CNTT',
            award_title: 'Giảng viên Xuất sắc Khoa CNTT',
            criteria: [
              {
                code: 'C1',
                title: 'Đạt Chiến sĩ thi đua cơ sở hoặc Hoàn thành xuất sắc nhiệm vụ',
                source_reference: 'Điều 2',
                source_quote: 'đạt Chiến sĩ thi đua cơ sở năm 2026 hoặc Hoàn thành xuất sắc nhiệm vụ.',
                rule: {
                  type: 'count',
                  filters: [
                    { field: 'title', operator: 'in', value: ['Chiến sĩ thi đua cơ sở', 'Hoàn thành xuất sắc nhiệm vụ'] },
                  ],
                  target: 1,
                  comparator: 'gte',
                  measure_unit: 'danh hiệu',
                },
              },
              {
                code: 'C2',
                title: 'Khen thưởng đóng góp cộng đồng cấp Trường hoặc cấp Tỉnh',
                source_reference: 'Điều 3',
                source_quote: 'Khen thưởng đóng góp cộng đồng từ cấp Trường hoặc cấp Tỉnh trở lên.',
                rule: {
                  type: 'count',
                  filters: [
                    { field: 'title', operator: 'eq', value: 'hoạt động cộng đồng' },
                    { field: 'issuer', operator: 'in', value: ['cấp Trường', 'cấp Tỉnh'] },
                  ],
                  target: 1,
                  comparator: 'gte',
                  measure_unit: 'bằng khen',
                },
              },
            ],
          }],
        }),
      };
    },
  };

  const result = await proposeMultiAwardRegulation(sourceText, { provider });
  const c1Rule = result.awards[0].criteria[0].rule;
  assert.equal(c1Rule.operator, 'OR');
  assert.equal(c1Rule.rules.length, 2);
  assert.equal(c1Rule.rules[0].filters[0].operator, 'contains');

  const c2Rule = result.awards[0].criteria[1].rule;
  assert.equal(c2Rule.filters.length, 1);
  assert.equal(c2Rule.filters[0].field, 'title');
  assert.equal(c2Rule.filters[0].operator, 'contains');

  const achievements = [
    { id: 1, title: 'Danh hiệu Chiến sĩ thi đua cơ sở năm 2026', achieved_at: '2026-11-18', attributes: {} },
    { id: 2, title: 'Cá nhân tiêu biểu hoạt động cộng đồng và chuyển đổi số năm 2026', achieved_at: '2026-11-05', attributes: {} },
  ];
  assert.equal(evaluateRule(c1Rule, achievements, '2026-12-11').conclusion, 'MET');
  assert.equal(evaluateRule(c2Rule, achievements, '2026-12-11').conclusion, 'MET');
});

test('evaluateRule supports achieved_at gte/lte filters and boolean eq 1 with unrelated missing attributes; normalizeRuleNode hoists dates', async () => {
  const mixedAchievements = [
    { id: 1, title: 'Bài báo quốc tế ICAI', achieved_at: '2026-08-05', attributes: { kind: 'cong-bo' } },
    { id: 2, title: 'Lao động tiên tiến 2026', achieved_at: '2026-11-10', attributes: { kind: 'lao-dong-tien-tien' } },
    { id: 3, title: 'Giải thưởng khác', achieved_at: '2026-10-15', attributes: {} },
  ];

  const dateFilterRule = {
    type: 'count',
    filters: [
      { field: 'attributes.kind', operator: 'eq', value: 'cong-bo' },
      { field: 'achieved_at', operator: 'gte', value: '2026-01-01' },
      { field: 'achieved_at', operator: 'lte', value: '2026-12-31' },
    ],
    target: 1,
    comparator: 'gte',
    measure_unit: 'bài báo',
  };
  assert.equal(evaluateRule(dateFilterRule, mixedAchievements, '2026-12-11').conclusion, 'MET');

  const boolEqRule = {
    type: 'boolean',
    filters: [{ field: 'attributes.kind', operator: 'eq', value: 'lao-dong-tien-tien' }],
    target: 1,
    comparator: 'eq',
    measure_unit: 'điều kiện',
  };
  assert.equal(evaluateRule(boolEqRule, mixedAchievements, '2026-12-11').conclusion, 'MET');

  const sourceText = 'Điều 2. Có 01 bài báo năm 2026 và đạt Lao động tiên tiến.';
  const provider = {
    isPool: false,
    name: 'deepseek',
    async complete() {
      return {
        provider: 'deepseek',
        model: 'deepseek-flash',
        content: JSON.stringify({
          awards: [{
            award_code: 'NNC_QT',
            award_title: 'Nhà nghiên cứu công bố quốc tế',
            criteria: [
              {
                code: 'C1',
                title: 'Bài báo năm 2026',
                source_reference: 'Điều 2',
                source_quote: 'Có 01 bài báo năm 2026 và đạt Lao động tiên tiến.',
                rule: dateFilterRule,
              },
              {
                code: 'C2',
                title: 'Đạt Lao động tiên tiến',
                source_reference: 'Điều 2',
                source_quote: 'Có 01 bài báo năm 2026 và đạt Lao động tiên tiến.',
                rule: boolEqRule,
              },
            ],
          }],
        }),
      };
    },
  };
  const split = await proposeMultiAwardRegulation(sourceText, { provider });
  const r1 = split.awards[0].criteria[0].rule;
  const r2 = split.awards[0].criteria[1].rule;
  assert.equal(r1.from, '2026-01-01');
  assert.equal(r1.to, '2026-12-31');
  assert.equal(r1.filters.length, 1);
  assert.equal(r2.comparator, 'gte');
});
