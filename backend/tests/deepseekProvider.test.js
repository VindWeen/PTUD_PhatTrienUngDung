import test from 'node:test';
import assert from 'node:assert/strict';
import { DeepSeekProvider } from '../src/integrations/ai/providers/deepseekProvider.js';
import { extractCertificateInfo } from '../src/modules/vision.js';

test('DeepSeekProvider sends low thinking + json_object and strips reasoning_content', async (t) => {
  let captured;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    captured = { url, ...init };
    return Response.json({
      model: 'deepseek-flash',
      choices: [{
        message: {
          content: '{"conclusion":"MET"}',
          reasoning_content: 'INTERNAL_THINKING_DO_NOT_EXPOSE',
        },
      }],
      usage: { prompt_tokens: 120, completion_tokens: 30, total_tokens: 150 },
    });
  });

  const provider = new DeepSeekProvider('sk-test-key', 'deepseek-flash', 'https://api.deepseek.com');
  const result = await provider.complete({
    prompt: 'Evaluate',
    systemPrompt: 'System',
    temperature: 0,
    maxTokens: 4096,
    thinking: { type: 'enabled' },
    reasoningEffort: 'low',
    responseFormat: { type: 'json_object' },
  });

  assert.equal(captured.url, 'https://api.deepseek.com/chat/completions');
  assert.equal(captured.headers.Authorization, 'Bearer sk-test-key');
  const body = JSON.parse(captured.body);
  assert.equal(body.model, 'deepseek-flash');
  assert.deepEqual(body.thinking, { type: 'enabled' });
  assert.equal(body.reasoning_effort, 'low');
  assert.deepEqual(body.response_format, { type: 'json_object' });
  assert.equal(body.temperature, undefined);
  assert.equal(body.max_tokens, 4096);
  assert.equal(result.provider, 'deepseek');
  assert.equal(result.model, 'deepseek-flash');
  assert.equal(result.content, '{"conclusion":"MET"}');
  assert.equal(result.reasoning_content, undefined);
  assert.deepEqual(result.usage, { promptTokens: 120, completionTokens: 30, totalTokens: 150 });
});

test('extractCertificateInfo uses DeepSeek Vision with thinking disabled', async (t) => {
  const prevKey = process.env.DEEPSEEK_API_KEY;
  process.env.DEEPSEEK_API_KEY = 'sk-vision-test';
  let captured;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    captured = { url, ...init };
    return Response.json({
      model: 'deepseek-flash',
      choices: [{
        message: {
          content: JSON.stringify({
            title: 'Chứng nhận hoàn thành xuất sắc',
            recognitionYear: 2026,
            issueDate: '2026-05-10',
            issuer: 'Tổ chức A',
            decisionNumber: '12/QĐ',
            category: 'OTHER',
          }),
        },
      }],
      usage: { prompt_tokens: 50, completion_tokens: 40, total_tokens: 90 },
    });
  });

  try {
    const res = await extractCertificateInfo({
      buffer: Buffer.from('fake-png-bytes'),
      mimetype: 'image/png',
      originalname: 'cert.png',
    });

    assert.equal(res.success, true);
    assert.equal(res.fallback, false);
    assert.equal(res.data.title, 'Chứng nhận hoàn thành xuất sắc');
    assert.equal(captured.url, 'https://api.deepseek.com/chat/completions');
    const body = JSON.parse(captured.body);
    assert.deepEqual(body.thinking, { type: 'disabled' });
    assert.equal(body.reasoning_effort, 'none');
    assert.equal(body.temperature, 0.1);
    assert.deepEqual(body.response_format, { type: 'json_object' });
    assert.equal(body.messages[0].content[1].type, 'image_url');
    assert.match(body.messages[0].content[1].image_url.url, /^data:image\/png;base64,/);
  } finally {
    if (prevKey === undefined) delete process.env.DEEPSEEK_API_KEY;
    else process.env.DEEPSEEK_API_KEY = prevKey;
  }
});

test('DeepSeekProvider handles missing key, 429 rate limit, and abort timeout', async (t) => {
  const missing = new DeepSeekProvider('', 'deepseek-flash');
  await assert.rejects(missing.complete({ prompt: 'hi' }), { code: 'AI_PROVIDER_UNAVAILABLE' });

  const provider = new DeepSeekProvider('sk-test-key', 'deepseek-flash');
  t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 429, headers: { 'Retry-After': '12' } }));
  await assert.rejects(
    provider.complete({ prompt: 'hi' }),
    (err) => err.code === 'AI_RATE_LIMIT_EXCEEDED' && err.retryAfterSeconds === 12,
  );

  globalThis.fetch = async () => { throw new DOMException('aborted', 'AbortError'); };
  await assert.rejects(provider.complete({ prompt: 'hi' }), { code: 'AI_REQUEST_TIMEOUT' });
});
