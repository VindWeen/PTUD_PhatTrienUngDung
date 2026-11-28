import config from '../../../config/env.js';
import { AiProvider } from '../aiProviderInterface.js';
import { AiRateLimitError, AiTimeoutError, AiProviderUnavailableError } from '../aiErrors.js';

/**
 * Provider gọi trực tiếp DeepSeek API (OpenAI-compatible /chat/completions)
 * Hỗ trợ bật/tắt thinking mode, reasoning_effort, JSON output và Vision multimodal.
 */
export class DeepSeekProvider extends AiProvider {
  constructor(
    apiKey = config.DEEPSEEK_API_KEY,
    model = config.DEEPSEEK_MODEL,
    baseUrl = config.DEEPSEEK_BASE_URL,
  ) {
    super('deepseek');
    this.apiKey = apiKey;
    this.defaultModel = model || 'deepseek-flash';
    this.baseUrl = (baseUrl || 'https://api.deepseek.com').replace(/\/+$/, '');
    this.isPool = false;
  }

  async complete({
    prompt,
    systemPrompt,
    messages,
    model,
    temperature = 0.2,
    maxTokens = 2048,
    responseFormat,
    thinking,
    reasoningEffort,
    signal,
  } = {}) {
    if (!this.apiKey) {
      throw new AiProviderUnavailableError(this.name, 'Thiếu DEEPSEEK_API_KEY');
    }

    const requestMessages = Array.isArray(messages) && messages.length > 0
      ? messages
      : [
          ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
          { role: 'user', content: prompt },
        ];

    const selectedModel = model || this.defaultModel;
    const payload = {
      model: selectedModel,
      messages: requestMessages,
      max_tokens: maxTokens,
    };

    if (thinking) {
      payload.thinking = thinking;
    }
    if (reasoningEffort) {
      payload.reasoning_effort = reasoningEffort;
    }
    if (responseFormat) {
      payload.response_format = responseFormat;
    }

    // Chỉ gửi temperature khi thinking đã tắt (tránh lỗi/xung đột khi thinking đang bật)
    const isThinkingDisabled = thinking?.type === 'disabled' || reasoningEffort === 'none';
    if (isThinkingDisabled && typeof temperature === 'number') {
      payload.temperature = temperature;
    }

    const started = Date.now();
    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(payload),
        signal,
        redirect: 'error',
      });

      if (response.status === 429) {
        await response.body?.cancel();
        const seconds = Number(response.headers.get('retry-after'));
        throw new AiRateLimitError(Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : 60);
      }

      if (!response.ok) {
        let errDetail = '';
        try {
          const errJson = await response.json();
          if (errJson?.error?.message) {
            errDetail = ` (${String(errJson.error.message).slice(0, 200)})`;
          }
        } catch { /* ignore non-JSON error body */ }
        throw new AiProviderUnavailableError(this.name, `DeepSeek trả HTTP ${response.status}${errDetail}`);
      }

      let data;
      try {
        data = await response.json();
      } catch {
        throw new AiProviderUnavailableError(this.name, 'JSON phản hồi từ DeepSeek không hợp lệ');
      }

      const choice = data?.choices?.[0];
      const content = choice?.message?.content;
      if (data?.error || typeof content !== 'string' || !content.trim()) {
        const reason = choice?.finish_reason ? ` (finish_reason: ${choice.finish_reason})` : '';
        throw new AiProviderUnavailableError(this.name, `Thiếu nội dung trong phản hồi từ DeepSeek${reason}`);
      }

      return {
        content,
        model: data.model || selectedModel,
        provider: 'deepseek',
        isMock: false,
        usage: {
          promptTokens: data.usage?.prompt_tokens || 0,
          completionTokens: data.usage?.completion_tokens || 0,
          totalTokens: data.usage?.total_tokens || 0,
        },
        timestamp: new Date().toISOString(),
        latencyMs: Date.now() - started,
      };
    } catch (err) {
      if (signal?.aborted || err.name === 'AbortError' || err.name === 'TimeoutError') {
        throw new AiTimeoutError(config.AI_TIMEOUT_MS || 45000);
      }
      if (err.code) throw err;
      throw new AiProviderUnavailableError(this.name, 'Không kết nối được tới DeepSeek API');
    }
  }
}
