export type AiProviderType = 'GEMINI' | 'OPENAI' | 'OPENROUTER' | 'CUSTOM_OPENAI';

export interface AiProviderMeta {
  labelFa: string;
  defaultModel: string;
}

export const AI_PROVIDERS: Record<AiProviderType, AiProviderMeta> = {
  GEMINI: { labelFa: 'Google Gemini', defaultModel: 'gemini-2.5-flash' },
  OPENAI: { labelFa: 'OpenAI', defaultModel: 'gpt-4o-mini' },
  OPENROUTER: { labelFa: 'OpenRouter', defaultModel: 'google/gemini-2.5-flash' },
  CUSTOM_OPENAI: { labelFa: 'سرویس سفارشی (OpenAI-Compatible)', defaultModel: 'gpt-4o-mini' },
};

export interface AiProviderConfig {
  provider: AiProviderType;
  modelId: string;
  customBaseUrl: string;
}

export const DEFAULT_AI_CONFIG: AiProviderConfig = {
  provider: 'GEMINI',
  modelId: 'gemini-2.5-flash',
  customBaseUrl: '',
};

export function validateCustomBaseUrl(
  raw: string,
): { ok: true; value: string } | { ok: false; message: string } {
  const trimmed = raw.trim().replace(/\/+$/, '');
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, message: 'آدرس سرویس سفارشی معتبر نیست.' };
  }
  if (parsed.protocol !== 'https:') {
    return { ok: false, message: 'آدرس سرویس سفارشی باید با https:// شروع بشه.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, message: 'آدرس سرویس سفارشی نباید نام کاربری یا رمز داشته باشه.' };
  }
  if (parsed.search || parsed.hash) {
    return { ok: false, message: 'آدرس سرویس سفارشی نباید query یا fragment داشته باشه.' };
  }
  return { ok: true, value: `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '') };
}

export function buildProviderRequest(
  config: AiProviderConfig,
  apiKey: string,
  prompt: string,
): { ok: true; url: string; init: RequestInit } | { ok: false; message: string } {
  const model = config.modelId.trim() || AI_PROVIDERS[config.provider].defaultModel;

  if (config.provider === 'GEMINI') {
    // Security improvement over Android: send Gemini API key in header rather than URL query string.
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const body = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    });
    return {
      ok: true,
      url,
      init: {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body,
      },
    };
  }

  let baseUrl: string;
  if (config.provider === 'OPENAI') baseUrl = 'https://api.openai.com/v1';
  else if (config.provider === 'OPENROUTER') baseUrl = 'https://openrouter.ai/api/v1';
  else {
    const validated = validateCustomBaseUrl(config.customBaseUrl);
    if (!validated.ok) return validated;
    baseUrl = validated.value;
  }

  const body = JSON.stringify({
    model,
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
  });
  return {
    ok: true,
    url: `${baseUrl}/chat/completions`,
    init: {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      body,
    },
  };
}

export function extractProviderContent(
  provider: AiProviderType,
  responseText: string,
): { ok: true; value: string } | { ok: false; message: string } {
  let root: unknown;
  try {
    root = JSON.parse(responseText);
  } catch {
    return { ok: false, message: 'پاسخ سرویس هوش مصنوعی قابل خواندن نبود.' };
  }
  if (!root || typeof root !== 'object') {
    return { ok: false, message: 'ساختار پاسخ سرویس هوش مصنوعی نامعتبره.' };
  }
  const obj = root as Record<string, unknown>;
  if (provider === 'GEMINI') {
    const candidates = obj.candidates;
    const first = Array.isArray(candidates) ? (candidates[0] as Record<string, unknown> | undefined) : undefined;
    const content = first?.content as Record<string, unknown> | undefined;
    const parts = content?.parts;
    const part0 = Array.isArray(parts) ? (parts[0] as Record<string, unknown> | undefined) : undefined;
    if (typeof part0?.text === 'string') return { ok: true, value: part0.text };
    return { ok: false, message: 'پاسخی از Gemini دریافت نشد.' };
  }

  const choices = obj.choices;
  const first = Array.isArray(choices) ? (choices[0] as Record<string, unknown> | undefined) : undefined;
  const message = first?.message as Record<string, unknown> | undefined;
  if (typeof message?.content === 'string') return { ok: true, value: message.content };
  return { ok: false, message: 'پاسخ سرویس هوش مصنوعی نامعتبره.' };
}
