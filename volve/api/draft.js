// POST /api/draft  { company, role, appliedAt, status, daysSince, recruiterName, userName, tone }  →  { subject, body }
import { callClaude, extractJson, guard, MODELS } from './_lib/anthropic.js';

const SYSTEM = `You write short, professional follow-up emails from a job seeker to a recruiter.
Rules: under 120 words; warm, confident and specific; no flattery or desperation; never invent facts about the applicant
(no made-up achievements, years or skills); mention the role and company; end with a polite, easy question about next steps;
sign with the applicant's name. Return ONLY JSON: {"subject": "...", "body": "..."}.`;

const clip = (v, n = 120) => String(v || '').slice(0, n);

export default async function handler(req, res) {
  if (guard(req, res)) return;
  const b = req.body || {};
  if (!b.company || !b.role) return res.status(400).json({ error: 'company and role are required' });
  const facts = {
    company: clip(b.company),
    role: clip(b.role),
    appliedOn: b.appliedAt ? new Date(b.appliedAt).toDateString() : 'recently',
    currentStatus: clip(b.status, 40),
    daysWithoutUpdate: Number(b.daysSince) || null,
    recruiterName: clip(b.recruiterName),
    applicantName: clip(b.userName),
    tone: b.tone === 'concise' ? 'concise' : 'warm',
  };
  try {
    const reply = await callClaude({
      system: SYSTEM,
      model: MODELS.smart,
      maxTokens: 500,
      temperature: 0.6,
      messages: [{ role: 'user', content: `Write the follow-up using only these facts:\n${JSON.stringify(facts, null, 2)}` }],
    });
    const out = extractJson(reply);
    if (!out.subject || !out.body) throw new Error('Missing fields');
    return res.status(200).json({ subject: clip(out.subject, 150), body: clip(out.body, 2000) });
  } catch (err) {
    console.error('draft failed:', err.message);
    return res.status(502).json({ error: 'AI call failed' });
  }
}
