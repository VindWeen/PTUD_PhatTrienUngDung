import { z } from 'zod';
import config from '../config/env.js';
import { DeepSeekProvider } from '../integrations/ai/providers/deepseekProvider.js';
import { PoolProvider } from '../integrations/ai/providers/poolProvider.js';
import { GroqProvider } from '../integrations/ai/providers/groqProvider.js';
import { OpenRouterProvider } from '../integrations/ai/providers/openrouterProvider.js';
import { AppError, ValidationError } from '../utils/errors.js';
import { parseJsonObject } from './regulationSources.js';

const directEvaluationSchema = z.object({
  conclusion: z.enum(['MET', 'NOT_MET', 'INSUFFICIENT_DATA', 'NOT_APPLICABLE']),
  confidence: z.enum(['HIGH', 'MEDIUM', 'LOW']).default('MEDIUM'),
  summary: z.string().trim().min(1).max(4000),
  matched_achievements: z.array(z.object({
    achievement_id: z.number().int().positive().nullable().optional(),
    title: z.string().trim().min(1).max(300),
    reason: z.string().trim().min(1).max(1000),
  })).max(100).default([]),
  criteria_assessment: z.array(z.object({
    criterion_title: z.string().trim().min(1).max(300),
    status: z.enum(['MET', 'NOT_MET', 'INSUFFICIENT_DATA']),
    evidence_from_achievements: z.string().trim().max(1000).default(''),
    regulation_quote: z.string().trim().max(1000).default(''),
    gap: z.string().trim().max(1000).default(''),
  })).max(50).default([]),
  missing_or_next_steps: z.array(z.string().trim().min(1).max(500)).max(30).default([]),
});

function resolveProvider(provided) {
  if (provided) return provided;
  if (config.DEEPSEEK_API_KEY) return new DeepSeekProvider();
  if (config.AI_POOL_URL) return new PoolProvider(config.AI_POOL_URL, config.AI_POOL_TOKEN, config.AI_POOL_MODE);
  if (config.AI_PROVIDER === 'groq') return new GroqProvider();
  if (config.AI_PROVIDER === 'openrouter') return new OpenRouterProvider();
  return null;
}

function buildRegulationSourceText({ regulation, regulationText, criteria = [] }) {
  const rawText = String(regulationText || '').trim();
  if (rawText) {
    return { text: rawText.slice(0, 24000), mode: 'SOURCE_DOCUMENT', truncated: rawText.length > 24000 };
  }
  const lines = [];
  if (regulation?.name) lines.push(`Quy chế: ${regulation.name}`);
  if (regulation?.description) lines.push(`Mô tả: ${regulation.description}`);
  for (const c of criteria) {
    const parts = [c.title, c.description, c.source_reference ? `Căn cứ: ${c.source_reference}` : ''].filter(Boolean);
    if (parts.length) lines.push(`- ${parts.join(' | ')}`);
  }
  return { text: lines.join('\n').slice(0, 24000), mode: 'CRITERIA_SUMMARY', truncated: false };
}

function formatAchievementsForPrompt(achievements = []) {
  return achievements.slice(0, 80).map((item) => ({
    id: Number(item.id),
    title: item.title,
    type: item.type_name || item.typeName || null,
    achieved_at: item.achieved_at ? String(item.achieved_at).slice(0, 10) : null,
    issuer: item.issuer || null,
    level: item.level_code || null,
    attributes: item.attributes || item.attributes_json || {},
  }));
}

/**
 * Gửi trực tiếp hồ sơ thành tích và văn bản quy chế cho AI đọc, đối chiếu và trả về đánh giá tham khảo.
 */
export async function evaluateDirectWithAI({
  profile = {},
  achievements = [],
  regulation = {},
  regulationText = '',
  criteria = [],
  evaluationDate,
  provider: provided,
} = {}) {
  const provider = resolveProvider(provided);
  if (!provider) {
    throw new AppError('AI chưa được cấu hình; không thể chạy đánh giá trực tiếp.', 503, 'AI_UNAVAILABLE');
  }

  const source = buildRegulationSourceText({ regulation, regulationText, criteria });
  if (!source.text.trim()) {
    throw new ValidationError('Quy chế chưa có văn bản nguồn hoặc mô tả tiêu chí để AI đọc.');
  }

  const formattedAchievements = formatAchievementsForPrompt(achievements);
  const validAchievementsById = new Map(formattedAchievements.map((a) => [a.id, a]));

  const systemPrompt = [
    'Bạn là trợ lý đối chiếu hồ sơ thi đua & thành tích cá nhân.',
    'Nhiệm vụ: Đọc VĂN BẢN QUY CHẾ và DANH SÁCH THÀNH TÍCH CÁ NHÂN bên dưới, đánh giá xem người này có thể ĐẠT hay KHÔNG ĐẠT quy chế/danh hiệu được nêu trong văn bản tại ngày xét.',
    'Quy tắc bắt buộc:',
    '- Chỉ dựa trên dữ kiện có trong danh sách thành tích và văn bản quy chế, không bịa đặt thành tích hoặc điều khoản.',
    '- Nếu thiếu thông tin để kết luận chắc chắn một tiêu chí, đánh dấu INSUFFICIENT_DATA.',
    '- Viết giải thích bằng tiếng Việt tự nhiên, KHÔNG nhắc tên trường kỹ thuật hay mã tiếng Anh như person_type, LECTURER, STUDENT, STAFF, MET, NOT_MET trong nội dung văn bản.',
    '- Chỉ trả về DUY NHẤT một đối tượng JSON hợp lệ (không markdown, không giải thích ngoài JSON) theo cấu trúc:',
    '{"conclusion":"MET|NOT_MET|INSUFFICIENT_DATA|NOT_APPLICABLE","confidence":"HIGH|MEDIUM|LOW","summary":"Tóm tắt 1-3 câu tiếng Việt","matched_achievements":[{"achievement_id":1,"title":"Tên thành tích","reason":"Đóng góp cho tiêu chí nào"}],"criteria_assessment":[{"criterion_title":"Tên tiêu chí/điều khoản","status":"MET|NOT_MET|INSUFFICIENT_DATA","evidence_from_achievements":"Thành tích nào đáp ứng","regulation_quote":"Trích ngắn điều khoản","gap":"Phần còn thiếu nếu chưa đạt"}],"missing_or_next_steps":["Gợi ý bổ sung cụ thể"]}',
  ].join('\n');

  const safeProfile = profile || {};
  const rawPersonType = safeProfile.person_type || safeProfile.personType || 'OTHER';
  const personTypeLabels = {
    STUDENT: 'Sinh viên',
    LECTURER: 'Giảng viên',
    STAFF: 'Cán bộ / Nhân viên',
    OTHER: 'Khác',
  };

  const userPayload = {
    evaluation_date: evaluationDate || new Date().toISOString().slice(0, 10),
    applicant_profile: {
      full_name: safeProfile.full_name || safeProfile.fullName || null,
      role: personTypeLabels[rawPersonType] || 'Khác',
    },
    regulation: {
      name: regulation.name || null,
      version_label: regulation.version_label || null,
    },
    achievements_count: achievements.length,
    achievements: formattedAchievements,
    regulation_text: source.text,
  };

  try {
    const response = await provider.complete({
      prompt: JSON.stringify(userPayload),
      systemPrompt,
      temperature: 0,
      maxTokens: provider.isPool ? 4096 : 6000,
      thinking: { type: 'enabled' },
      reasoningEffort: 'low',
      responseFormat: { type: 'json_object' },
      signal: AbortSignal.timeout(config.AI_TIMEOUT_MS),
    });

    const parsed = directEvaluationSchema.safeParse(parseJsonObject(response.content));
    if (!parsed.success) {
      throw new ValidationError(
        'AI trả kết quả đánh giá không đúng cấu trúc; vui lòng thử lại.',
        Object.fromEntries(parsed.error.issues.map((issue) => [issue.path.join('.'), issue.message])),
      );
    }

    // Lọc bỏ hoàn toàn các thành tích ảo không tồn tại trong kho thật của người dùng
    const sanitizedMatches = parsed.data.matched_achievements
      .filter((item) => item.achievement_id && validAchievementsById.has(item.achievement_id))
      .map((item) => ({
        ...item,
        title: validAchievementsById.get(item.achievement_id).title || item.title,
      }));

    return {
      ...parsed.data,
      matched_achievements: sanitizedMatches,
      regulation_name: regulation.name || null,
      version_label: regulation.version_label || null,
      evaluation_date: userPayload.evaluation_date,
      source_mode: source.mode,
      source_truncated: source.truncated,
      achievements_evaluated: formattedAchievements.length,
      provider: response.provider || provider.name,
      model: response.model || null,
      latency_ms: response.latencyMs || null,
      usage: response.usage || null,
      advisory: true,
    };
  } catch (error) {
    if (error instanceof ValidationError) throw error;
    console.error('[AI_DIRECT_EVAL_ERROR]', error?.code || error?.name, error?.message);
    if (error instanceof AppError) throw error;
    throw new AppError('AI không khả dụng hoặc phản hồi không hợp lệ; hãy thử lại sau.', 503, 'AI_UNAVAILABLE');
  }
}
