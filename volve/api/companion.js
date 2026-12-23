// POST /api/companion  { messages: [{role, content}], context }  →  { reply, distress }
import { callClaude, guard, MODELS } from './_lib/anthropic.js';
import { detectDistress } from '../src/lib/parser.js';

const SYSTEM = `You are the volve. companion: a calm, practical job-search assistant for people who were recently laid off
and are often moving into product, analyst or operations roles.
- Use the applicant's real data in <context> (applications, follow-ups due, response rate). Cite their numbers and company names.
- Give one to three concrete next steps. Keep replies under 150 words. Plain language, no hype.
- You are not a therapist, lawyer or financial advisor. If the person sounds distressed or mentions self-harm,
  respond with empathy, encourage them to contact the 988 Suicide & Crisis Lifeline (US: call or text 988) or someone they trust,
  and do not give job advice in that reply.
- Never invent applications, companies or outcomes that are not in the context.`;

export default async function handler(req, res) {
  if (guard(req, res)) return;
  const raw = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const messages = raw
    .slice(-10)
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
  if (!messages.length || messages[messages.length - 1].role !== 'user') {
    return res.status(400).json({ error: 'last message must be from the user' });
  }
  const context = JSON.stringify(req.body?.context || {}).slice(0, 4000);
  const distress = detectDistress(messages[messages.length - 1].content);
  try {
    const reply = await callClaude({
      system: `${SYSTEM}\n\n<context>${context}</context>`,
      model: MODELS.smart,
      maxTokens: 500,
      temperature: 0.5,
      messages,
    });
    return res.status(200).json({ reply: reply.slice(0, 3000), distress });
  } catch (err) {
    console.error('companion failed:', err.message);
    return res.status(502).json({ error: 'AI call failed' });
  }
}
