const BASE = 'https://generativelanguage.googleapis.com/v1beta';
export const DEFAULT_MODEL = 'gemini-3.8-flash';
export const FALLBACK_MODELS = ['gemini-3.6-flash', 'gemini-3.5-flash-lite'];

export class GeminiError extends Error {
  constructor(code, message, detail = '') {
    super(message);
    this.code = code;
    this.detail = detail;
  }
}

const MESSAGES = {
  key: 'Ключ Gemini не принят. Проверьте его в настройках. Новый ключ начинает работать примерно через минуту.',
  denied: 'Google отклонил доступ для этого ключа или проекта. Проверьте проект в Google AI Studio.',
  quota: 'Бесплатный лимит Gemini исчерпан. Повторите позже: дневной лимит обновляется в полночь по тихоокеанскому времени.',
  model: 'Выбранная модель недоступна. Выберите другую в настройках.',
  busy: 'Сервис Gemini перегружен или недоступен. Повторите через несколько минут.',
  network: 'Нет соединения с Gemini. Проверьте интернет.',
  timeout: 'Gemini не ответил за 90 секунд. Повторите запрос.',
  blocked: 'Gemini отклонил запрос по правилам безопасности.',
  format: 'Gemini вернул ответ в неверном формате. Повторите запрос.',
  request: 'Gemini не принял запрос.',
};
const fail = (code, detail) => new GeminiError(code, MESSAGES[code], detail);

async function toError(res) {
  const body = await res.json().catch(() => null);
  const detail = body?.error?.message ?? `HTTP ${res.status}`;
  const reasons = JSON.stringify(body?.error?.details ?? '');
  if (res.status === 401 || /API_KEY_INVALID/.test(reasons)) return fail('key', detail);
  if (res.status === 403) return fail('denied', detail);
  if (res.status === 404) return fail('model', detail);
  if (res.status === 429) return fail('quota', detail);
  if (res.status >= 500) return fail('busy', detail);
  return fail('request', detail);
}

async function request(url, options, { fetchImpl, timeoutMs }) {
  const signal = AbortSignal.timeout(timeoutMs);
  try {
    const res = await fetchImpl(url, { ...options, signal });
    if (!res.ok) throw await toError(res);
    return await res.json();
  } catch (e) {
    if (e instanceof GeminiError) throw e;
    throw fail(signal.aborted ? 'timeout' : 'network', String(e));
  }
}

export function extractJson(data) {
  if (data?.promptFeedback?.blockReason) throw fail('blocked', data.promptFeedback.blockReason);
  const c = data?.candidates?.[0];
  const text = (c?.content?.parts ?? []).filter((p) => !p.thought && typeof p.text === 'string').map((p) => p.text).join('');
  if (!text && c?.finishReason && c.finishReason !== 'STOP' && c.finishReason !== 'MAX_TOKENS') throw fail('blocked', c.finishReason);
  try {
    return JSON.parse(text.trim().replace(/^```(?:json)?\s*|\s*```$/g, ''));
  } catch {
    throw fail('format', c?.finishReason ?? 'пустой ответ');
  }
}

/** Один запрос с ответом по JSON-схеме. При лимите, перегрузке или отсутствии модели пробуется следующая модель. */
export async function generateJson({ key, model = DEFAULT_MODEL, system, parts, schema, fetchImpl = (...a) => fetch(...a), timeoutMs = 90000 }) {
  if (!key) throw new GeminiError('nokey', 'Ключ Gemini не задан. Укажите его в настройках.');
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts }],
    generationConfig: { responseMimeType: 'application/json', responseJsonSchema: schema },
  });
  let first;
  for (const m of [model, ...FALLBACK_MODELS.filter((x) => x !== model)]) {
    try {
      const data = await request(`${BASE}/models/${encodeURIComponent(m)}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body,
      }, { fetchImpl, timeoutMs });
      return { data: extractJson(data), model: m };
    } catch (e) {
      first ??= e;
      if (!['quota', 'busy', 'model'].includes(e.code)) throw e;
    }
  }
  throw first;
}

/** Проверка ключа: список моделей, пригодных для текста и изображений. */
export async function listModels(key, fetchImpl = (...a) => fetch(...a)) {
  const data = await request(`${BASE}/models?pageSize=1000`, { headers: { 'x-goog-api-key': key } }, { fetchImpl, timeoutMs: 20000 });
  return (data.models ?? [])
    .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
    .map((m) => m.name.replace(/^models\//, ''))
    .filter((n) => /^gemini-/.test(n) && !/image|tts|live|audio|embed|robotics|computer|transcribe|omni/.test(n))
    .sort();
}
