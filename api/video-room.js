// Video rooms for mentor sessions. With DAILY_API_KEY set, creates (or reuses) a Daily room that expires
// after the session; without it, returns 501 and the browser uses a free Jitsi Meet room instead.
import crypto from 'node:crypto';

const DAILY = 'https://api.daily.co/v1/rooms';
const VALID = /^(mr-[\w-]+~[\w-]+|gs-[\w-]+)$/;

export function roomName(roomId, secret) {
  const hash = crypto.createHmac('sha256', secret).update(roomId).digest('hex').slice(0, 16);
  return `volve-${roomId.replace(/[^a-z0-9]/gi, '').slice(0, 20)}-${hash}`.toLowerCase();
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  const key = process.env.DAILY_API_KEY;
  if (!key) return res.status(501).json({ error: 'No video provider configured', fallback: 'jitsi' });
  const { roomId, minutes = 60 } = req.body || {};
  if (typeof roomId !== 'string' || !VALID.test(roomId)) return res.status(400).json({ error: 'Invalid room id' });

  const name = roomName(roomId, key);
  const headers = { 'content-type': 'application/json', authorization: `Bearer ${key}` };
  try {
    const existing = await fetch(`${DAILY}/${name}`, { headers });
    if (existing.ok) {
      const room = await existing.json();
      return res.status(200).json({ provider: 'daily', url: room.url });
    }
    const exp = Math.floor(Date.now() / 1000) + Math.min(Number(minutes) || 60, 180) * 60 + 2 * 3600;
    const created = await fetch(DAILY, {
      method: 'POST',
      headers,
      body: JSON.stringify({ name, privacy: 'public', properties: { exp, enable_prejoin_ui: false, enable_screenshare: true, enable_chat: true, max_participants: 30 } }),
    });
    if (!created.ok) throw new Error(`Daily ${created.status}`);
    const room = await created.json();
    return res.status(200).json({ provider: 'daily', url: room.url });
  } catch (e) {
    return res.status(502).json({ error: 'Video provider unavailable', fallback: 'jitsi' });
  }
}
