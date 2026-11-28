import test from 'node:test';
import assert from 'node:assert/strict';
import { extractCertificateInfo } from '../src/modules/vision.js';
import { proposeMultiAwardRegulation } from '../src/modules/regulationSources.js';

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
