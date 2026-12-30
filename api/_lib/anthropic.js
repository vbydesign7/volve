// Shared helper for the Vercel serverless functions. Calls the Anthropic Messages API with fetch,
// so no SDK dependency is needed. The API key never leaves the server.

const API_URL = 'https://api.anthropic.com/v1/messages';

export const MODELS = {
  fast: process.env.ANTHROPIC_MODEL_FAST || 'claude-haiku-5-5',
  smart: process.env.ANTHROPIC_MODEL_SMART || 'claude-sonnet-5-5',
};

export function aiEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export async function callClaude({ system, messages, model = MODELS.fast, maxTokens = 600, temperature = 0.2 }) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({ model, system, messages, max_tokens: maxTokens, temperature }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Anthropic API ${res.status}: ${detail.slice(0, 200)}`);
  }
  const data = await res.json();
  return (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
}

/** Pull the first JSON object out of a model reply. */
export function extractJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('No JSON in reply');
  return JSON.parse(text.slice(start, end + 1));
}

// Best-effort per-IP rate limit (resets when the function instance is recycled).
const hits = new Map();
export function rateLimited(req, limit = 30, windowMs = 60_000) {
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const nowMs = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => nowMs - t < windowMs);
  recent.push(nowMs);
  hits.set(ip, recent);
  return recent.length > limit;
}

/** Common guard: method, AI key, rate limit. Returns true if the request was already answered. */
export function guard(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Use POST' });
    return true;
  }
  if (!aiEnabled()) {
    // 501 tells the browser to use its built-in fallback.
    res.status(501).json({ error: 'AI is not configured on this deployment' });
    return true;
  }
  if (rateLimited(req)) {
    res.status(429).json({ error: 'Too many requests, try again in a minute' });
    return true;
  }
  return false;
}
