import { describe, expect, it, vi } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import {
  AI_PROVIDERS,
  type AiProviderConfig,
  validateCustomBaseUrl,
} from '../../src/lib/ai/providers';
import { generateProposal, testConnection } from '../../src/lib/ai/byok';
import {
  clearApiKey,
  hasApiKey,
  readAiConfig,
  readApiKey,
  saveApiKey,
  writeAiConfig,
} from '../../src/lib/ai/key-store';
import { openDatabase, writeSnapshot } from '../../src/lib/data/db';
import { emptyBackup } from '../../src/lib/domain/model';

const SAMPLE_PROPOSAL = JSON.stringify({
  summaryFa: 'برنامه پیشنهادی آماده است',
  tasksToCreate: [{ title: 'مرور زیست', estimatedMinutes: 30, priority: 'P2' }],
});

const geminiResponse = (text: string) =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status: 200 });

const openAiResponse = (text: string) =>
  new Response(JSON.stringify({ choices: [{ message: { content: text } }] }), { status: 200 });

describe('BYOK providers & URL validation', () => {
  it('matches Android provider labels and default models', () => {
    expect(AI_PROVIDERS.GEMINI).toEqual({ labelFa: 'Google Gemini', defaultModel: 'gemini-2.5-flash' });
    expect(AI_PROVIDERS.OPENAI).toEqual({ labelFa: 'OpenAI', defaultModel: 'gpt-4o-mini' });
    expect(AI_PROVIDERS.OPENROUTER).toEqual({ labelFa: 'OpenRouter', defaultModel: 'google/gemini-2.5-flash' });
    expect(AI_PROVIDERS.CUSTOM_OPENAI).toEqual({ labelFa: 'سرویس سفارشی (OpenAI-Compatible)', defaultModel: 'gpt-4o-mini' });
  });

  it('rejects non-HTTPS, userinfo, query, and fragment on custom base URLs', () => {
    expect(validateCustomBaseUrl('http://example.com/v1').ok).toBe(false);
    expect(validateCustomBaseUrl('https://user:pass@example.com/v1').ok).toBe(false);
    expect(validateCustomBaseUrl('https://example.com/v1?foo=bar').ok).toBe(false);
    expect(validateCustomBaseUrl('https://example.com/v1#frag').ok).toBe(false);
    expect(validateCustomBaseUrl('not-a-url').ok).toBe(false);
    expect(validateCustomBaseUrl('https://proxy.example.com/v1/')).toEqual({
      ok: true,
      value: 'https://proxy.example.com/v1',
    });
  });

  it('sends Gemini key in header (never query string) and parses proposal', async () => {
    const key = 'SECRET-GEMINI-KEY-123';
    const fetchFn = vi.fn(async () => geminiResponse(SAMPLE_PROPOSAL));
    const config: AiProviderConfig = { provider: 'GEMINI', modelId: '', customBaseUrl: '' };

    const res = await generateProposal(config, key, 'برنامه بچین', { fetchFn });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.summaryFa).toBe('برنامه پیشنهادی آماده است');

    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent');
    expect(url).not.toContain(key);
    expect(url).not.toContain('key=');
    expect(init.method).toBe('POST');
    expect(init.signal).toBeInstanceOf(AbortSignal);
    const headers = new Headers(init.headers);
    expect(headers.get('x-goog-api-key')).toBe(key);
    const body = JSON.parse(String(init.body));
    expect(body.contents[0].parts[0].text).toBe('برنامه بچین');
    expect(body.generationConfig.responseMimeType).toBe('application/json');
  });

  it('calls OpenAI, OpenRouter, and CUSTOM_OPENAI with bearer header and expected bodies', async () => {
    const cases: Array<[AiProviderConfig, string, string]> = [
      [{ provider: 'OPENAI', modelId: '', customBaseUrl: '' }, 'https://api.openai.com/v1/chat/completions', 'gpt-4o-mini'],
      [{ provider: 'OPENROUTER', modelId: '', customBaseUrl: '' }, 'https://openrouter.ai/api/v1/chat/completions', 'google/gemini-2.5-flash'],
      [{ provider: 'CUSTOM_OPENAI', modelId: 'my-model', customBaseUrl: 'https://llm.example.com/v1/' }, 'https://llm.example.com/v1/chat/completions', 'my-model'],
    ];

    for (const [config, expectedUrl, expectedModel] of cases) {
      const key = `SK-${config.provider}-999`;
      const fetchFn = vi.fn(async () => openAiResponse(SAMPLE_PROPOSAL));
      const res = await generateProposal(config, key, 'سلام', { fetchFn });
      expect(res.ok).toBe(true);

      const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
      expect(url).toBe(expectedUrl);
      expect(url).not.toContain(key);
      expect(init.method).toBe('POST');
      const headers = new Headers(init.headers);
      expect(headers.get('authorization')).toBe(`Bearer ${key}`);
      const body = JSON.parse(String(init.body));
      expect(body.model).toBe(expectedModel);
      expect(body.messages[0]).toEqual({ role: 'user', content: 'سلام' });
      expect(body.response_format).toEqual({ type: 'json_object' });
    }
  });

  it('handles malformed JSON, 401, 429, CORS/network, HTML error, and abort without leaking key', async () => {
    const key = 'SUPER-SECRET-TOKEN';
    const config: AiProviderConfig = { provider: 'OPENAI', modelId: 'gpt-4o-mini', customBaseUrl: '' };

    const malformed = await generateProposal(config, key, 'p', {
      fetchFn: async () => openAiResponse('not json {'),
    });
    expect(malformed.ok).toBe(false);
    if (!malformed.ok) expect(malformed.error.code).toBe('PARSE');

    const unauth = await generateProposal(config, key, 'p', {
      fetchFn: async () => new Response(`bad key ${key}`, { status: 401 }),
    });
    expect(unauth.ok).toBe(false);
    if (!unauth.ok) {
      expect(unauth.error.code).toBe('AUTH');
      expect(JSON.stringify(unauth.error)).not.toContain(key);
    }

    const rate = await generateProposal(config, key, 'p', {
      fetchFn: async () => new Response(`quota ${key}`, { status: 429 }),
    });
    expect(rate.ok).toBe(false);
    if (!rate.ok) {
      expect(rate.error.code).toBe('RATE_LIMIT');
      expect(JSON.stringify(rate.error)).not.toContain(key);
    }

    const cors = await generateProposal(config, key, 'p', {
      fetchFn: async () => { throw new TypeError('Failed to fetch'); },
    });
    expect(cors.ok).toBe(false);
    if (!cors.ok) {
      expect(cors.error.code).toBe('CORS_OR_NETWORK');
      expect(cors.error.message).toContain('درخواست مستقیم از مرورگر مسدود شد');
      expect(JSON.stringify(cors.error)).not.toContain(key);
    }

    const htmlErr = await generateProposal(config, key, 'p', {
      fetchFn: async () => new Response('<html>blocked</html>', { status: 403, headers: { 'content-type': 'text/html' } }),
    });
    expect(htmlErr.ok).toBe(false);
    if (!htmlErr.ok) expect(htmlErr.error.code).toBe('AUTH');

    const controller = new AbortController();
    controller.abort();
    const aborted = await generateProposal(config, key, 'p', {
      signal: controller.signal,
      fetchFn: async (_u, init) => {
        if (init?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
        return openAiResponse(SAMPLE_PROPOSAL);
      },
    });
    expect(aborted.ok).toBe(false);
    if (!aborted.ok) expect(aborted.error.code).toBe('ABORTED');
  });

  it('testConnection returns label on 200 without leaking key', async () => {
    const config: AiProviderConfig = { provider: 'GEMINI', modelId: 'gemini-2.5-flash', customBaseUrl: '' };
    const res = await testConnection(config, 'TEST-KEY', {
      fetchFn: async () => geminiResponse(SAMPLE_PROPOSAL),
    });
    expect(res).toEqual({ ok: true, value: 'اتصال با Google Gemini برقرار شد' });
  });
});

describe('Key store & ai_config isolation', () => {
  it('stores API keys in separate bejonb-ai DB and clears cleanly', async () => {
    const idb = new IDBFactory();
    expect(await hasApiKey(idb)).toBe(false);
    expect(await readApiKey(idb)).toBeNull();

    await saveApiKey(idb, '  sk-local-123  ');
    expect(await hasApiKey(idb)).toBe(true);
    expect(await readApiKey(idb)).toBe('sk-local-123');

    const appDb = await openDatabase(idb);
    const snap = emptyBackup();
    await writeSnapshot(appDb, 'state', snap);
    expect(JSON.stringify(snap)).not.toContain('sk-local-123');
    appDb.close();

    await clearApiKey(idb);
    expect(await hasApiKey(idb)).toBe(false);
    expect(await readApiKey(idb)).toBeNull();
  });

  it('reads/writes ai_config in kv outside state and demo_state', async () => {
    const idb = new IDBFactory();
    const db = await openDatabase(idb);
    const snap = emptyBackup();
    await writeSnapshot(db, 'state', snap);

    expect(await readAiConfig(db)).toEqual({
      provider: 'GEMINI',
      modelId: 'gemini-2.5-flash',
      customBaseUrl: '',
    });

    const next: AiProviderConfig = {
      provider: 'OPENROUTER',
      modelId: 'openai/gpt-4o-mini',
      customBaseUrl: '',
    };
    await writeAiConfig(db, next);
    expect(await readAiConfig(db)).toEqual(next);

    // Writing a new snapshot never wipes ai_config
    await writeSnapshot(db, 'state', { ...snap, exportedAt: 123 });
    expect(await readAiConfig(db)).toEqual(next);
    db.close();
  });
});
