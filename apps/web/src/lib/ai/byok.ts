import { parseProposalJson } from './parse-proposal';
import {
  AI_PROVIDERS,
  type AiProviderConfig,
  buildProviderRequest,
  extractProviderContent,
} from './providers';
import type { AiActionProposal } from './types';

export type AiRequestErrorCode =
  | 'NO_KEY'
  | 'INVALID_URL'
  | 'AUTH'
  | 'RATE_LIMIT'
  | 'MODEL_OR_REQUEST'
  | 'SERVER'
  | 'CORS_OR_NETWORK'
  | 'TIMEOUT'
  | 'ABORTED'
  | 'PARSE';

export interface AiRequestError {
  code: AiRequestErrorCode;
  status?: number;
  message: string;
}

export type ByokResult<T> = { ok: true; value: T } | { ok: false; error: AiRequestError };

export interface ByokOptions {
  fetchFn?: typeof fetch;
  signal?: AbortSignal;
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 30_000;
const TEST_PING_PROMPT =
  'فقط یک JSON معتبر برگردان: {"summaryFa":"اتصال برقرار شد","tasksToCreate":[{"title":"تست اتصال","estimatedMinutes":15}],"flashcardsToCreate":[],"reschedules":[]}';

function mapHttpError(status: number): AiRequestError {
  if (status === 401 || status === 403) {
    return { code: 'AUTH', status, message: `کلید API نامعتبره یا دسترسی نداره (${status}).` };
  }
  if (status === 429) {
    return { code: 'RATE_LIMIT', status, message: 'سهمیه یا محدودیت نرخ درخواست پر شده (429).' };
  }
  if (status >= 500 && status <= 599) {
    return { code: 'SERVER', status, message: `خطای موقت از سمت سرور هوش مصنوعی (${status}).` };
  }
  if (status === 404) {
    return { code: 'MODEL_OR_REQUEST', status, message: 'مدل یا آدرس انتخاب‌شده پیدا نشد (404).' };
  }
  return { code: 'MODEL_OR_REQUEST', status, message: `درخواست رد شد (کد ${status}). تنظیمات مدل رو بررسی کن.` };
}

async function callProvider(
  config: AiProviderConfig,
  apiKey: string,
  prompt: string,
  options: ByokOptions = {},
): Promise<ByokResult<string>> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    return { ok: false, error: { code: 'NO_KEY', message: 'کلید API وارد نشده.' } };
  }
  const built = buildProviderRequest(config, cleanKey, prompt);
  if (!built.ok) {
    return { ok: false, error: { code: 'INVALID_URL', message: built.message } };
  }

  const fetchFn = options.fetchFn ?? fetch;
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  const onExternalAbort = () => controller.abort();
  if (options.signal) {
    if (options.signal.aborted) controller.abort();
    else options.signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const response = await fetchFn(built.url, { ...built.init, signal: controller.signal });
    if (!response.ok) {
      return { ok: false, error: mapHttpError(response.status) };
    }
    const text = await response.text();
    const extracted = extractProviderContent(config.provider, text);
    if (!extracted.ok) {
      return { ok: false, error: { code: 'PARSE', message: extracted.message } };
    }
    return { ok: true, value: extracted.value };
  } catch (err) {
    if (timedOut) {
      return { ok: false, error: { code: 'TIMEOUT', message: 'زمان انتظار پاسخ تموم شد.' } };
    }
    if (options.signal?.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
      return { ok: false, error: { code: 'ABORTED', message: 'درخواست لغو شد.' } };
    }
    return {
      ok: false,
      error: {
        code: 'CORS_OR_NETWORK',
        message: 'درخواست مستقیم از مرورگر مسدود شد. از مسیر آفلاین / بدون کلید استفاده کن.',
      },
    };
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', onExternalAbort);
  }
}

export async function generateProposal(
  config: AiProviderConfig,
  apiKey: string,
  prompt: string,
  options: ByokOptions = {},
): Promise<ByokResult<AiActionProposal>> {
  const raw = await callProvider(config, apiKey, prompt, options);
  if (!raw.ok) return raw;
  const parsed = parseProposalJson(raw.value);
  if (!parsed.ok) {
    return { ok: false, error: { code: 'PARSE', message: parsed.error.message } };
  }
  return { ok: true, value: parsed.value };
}

export async function testConnection(
  config: AiProviderConfig,
  apiKey: string,
  options: ByokOptions = {},
): Promise<ByokResult<string>> {
  const raw = await callProvider(config, apiKey, TEST_PING_PROMPT, options);
  if (!raw.ok) return raw;
  return { ok: true, value: `اتصال با ${AI_PROVIDERS[config.provider].labelFa} برقرار شد` };
}
