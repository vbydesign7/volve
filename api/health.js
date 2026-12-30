import { aiEnabled, MODELS } from './_lib/anthropic.js';

export default function handler(req, res) {
  res.status(200).json({ ai: aiEnabled(), models: aiEnabled() ? MODELS : null });
}
