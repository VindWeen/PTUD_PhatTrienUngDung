import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateDirectWithAI } from '../src/modules/aiDirectEvaluator.js';

test('evaluateDirectWithAI validates output and strips hallucinated achievement_ids', async () => {
  const provider = {
    isPool: true,
    name: 'fixture-pool',
    async complete(args) {
      assert.equal(args.maxTokens, 4096);
      const sent = JSON.parse(args.prompt);
      assert.equal(sent.achievements.length, 2);
      assert.match(sent.regulation_text, /2 bài báo/);
      return {
        provider: 'groq',
        model: 'openai/gpt-oss-20b',
        latencyMs: 320,
        usage: { promptTokens: 100, completionTokens: 80, totalTokens: 180 },
        content: JSON.stringify({
          conclusion: 'NOT_MET',
          confidence: 'HIGH',
          summary: 'Mới có 1 bài báo khoa học, thiếu 1 bài báo so với yêu cầu 2 bài.',
          matched_achievements: [
            { achievement_id: 10, title: 'Bài báo Scopus Q2', reason: 'Đáp ứng 1/2 bài báo khoa học' },
            { achievement_id: 9999, title: 'Thành tích ảo', reason: 'ID không tồn tại phải bị xóa' },
          ],
          criteria_assessment: [
            {
              criterion_title: 'Bài báo khoa học',
              status: 'NOT_MET',
              evidence_from_achievements: 'Bài báo Scopus Q2',
              regulation_quote: 'hoàn thành ít nhất 2 bài báo khoa học',
              gap: 'Còn thiếu 1 bài báo',
            },
          ],
          missing_or_next_steps: ['Bổ sung thêm 1 bài báo khoa học'],
        }),
      };
    },
  };

  const result = await evaluateDirectWithAI({
    profile: { full_name: 'Nguyễn Văn A', person_type: 'LECTURER' },
    achievements: [
      { id: 10, title: 'Bài báo Scopus Q2', achieved_at: '2026-03-01', type_name: 'Bài báo khoa học' },
      { id: 11, title: '300 tiết giảng dạy', achieved_at: '2026-04-01', type_name: 'Giờ giảng' },
    ],
    regulation: { name: 'Chiến sĩ thi đua cơ sở', version_label: '2026' },
    regulationText: 'Điều 2. Giảng viên phải hoàn thành ít nhất 2 bài báo khoa học và 270 tiết giảng dạy.',
    evaluationDate: '2026-11-21',
    provider,
  });

  assert.equal(result.conclusion, 'NOT_MET');
  assert.equal(result.advisory, true);
  assert.equal(result.matched_achievements.length, 1);
  assert.equal(result.matched_achievements[0].achievement_id, 10);
  assert.equal(result.matched_achievements[0].title, 'Bài báo Scopus Q2');
  assert.equal(result.source_mode, 'SOURCE_DOCUMENT');
});

test('evaluateDirectWithAI rejects when regulation has neither source text nor criteria', async () => {
  await assert.rejects(
    evaluateDirectWithAI({
      regulation: {},
      regulationText: '',
      criteria: [],
      provider: { isPool: true, name: 'fixture', async complete() { return {}; } },
    }),
    { code: 'VALIDATION_ERROR' },
  );
});
