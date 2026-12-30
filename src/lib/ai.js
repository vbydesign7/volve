// Client side of the AI features. Each call tries the serverless function first (Claude),
// and falls back to local rules/templates so the app always works, even with no API key.
import { parseEmail, detectDistress } from './parser.js';
import { summarize, isFollowUpDue, daysSinceActivity, nextBestAction } from './rules.js';

async function post(path, body, timeoutMs = 20000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const type = res.headers.get('content-type') || '';
    if (!type.includes('application/json')) throw new Error('Not JSON');
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

/** Is live AI available? Used for the "AI: Live / Demo mode" pill. */
export async function checkAI() {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data.ai);
  } catch {
    return false;
  }
}

export async function classifyEmail(text) {
  try {
    const data = await post('/api/classify', { text });
    if (data && 'status' in data) return { ...data, source: 'ai' };
    throw new Error('Bad shape');
  } catch {
    return parseEmail(text);
  }
}

export function templateDraft({ app, recruiter, userName, tone = 'warm' }) {
  const first = recruiter?.name?.split(' ')[0];
  const greet = first ? `Hi ${first},` : 'Hello,';
  const applied = app.appliedAt
    ? new Date(app.appliedAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })
    : 'recently';
  const closer =
    tone === 'concise'
      ? 'Is there an update you can share on timing?'
      : "I'd love to hear whether there's an update on timing, and I'm happy to share anything else that would help.";
  const body = `${greet}

I applied for the ${app.role} role at ${app.company} on ${applied} and wanted to follow up. I'm still very interested in the position and believe my experience would help the team.

${closer}

Thank you for your time,
${userName || ''}`.trim();
  return { subject: `Following up: ${app.role} application`, body, source: 'template' };
}

export async function draftFollowUp({ app, recruiter, userName, tone }) {
  try {
    const data = await post('/api/draft', {
      company: app.company,
      role: app.role,
      appliedAt: app.appliedAt,
      status: app.status,
      daysSince: daysSinceActivity(app),
      recruiterName: recruiter?.name || '',
      userName,
      tone,
    });
    if (data?.subject && data?.body) return { ...data, source: 'ai' };
    throw new Error('Bad shape');
  } catch {
    return templateDraft({ app, recruiter, userName, tone });
  }
}

/** A short, factual summary of the user's search that is sent to the companion as context. */
export function searchContext(state) {
  const apps = state.applications;
  const s = summarize(apps);
  const due = apps.filter((a) => isFollowUpDue(a)).map((a) => `${a.company} (${a.role}, ${daysSinceActivity(a)} days)`);
  const active = apps
    .filter((a) => ['Recruiter Screen', 'Interview Invitation', 'Interviewing', 'Offer'].includes(a.status))
    .map((a) => `${a.company} – ${a.role}: ${a.status}`);
  return {
    name: state.user?.name || '',
    targetRole: state.user?.targetRole || '',
    totals: { applications: s.total, awaiting: s.awaiting, responseRatePct: s.responseRate, interviews: s.interviews, offers: s.offers },
    followUpsDue: due,
    activeProcesses: active,
  };
}

export const SUPPORT_RESOURCES = [
  { label: '988 Suicide & Crisis Lifeline (US): call or text 988', href: 'tel:988' },
  { label: 'Crisis Text Line: text HOME to 741741', href: 'sms:741741' },
  { label: 'Outside the US: findahelpline.com', href: 'https://findahelpline.com' },
];

export async function companionReply(messages, state) {
  const last = messages[messages.length - 1]?.content || '';
  const distress = detectDistress(last);
  try {
    const data = await post('/api/companion', { messages: messages.slice(-10), context: searchContext(state) }, 30000);
    if (data?.reply) return { reply: data.reply, distress: distress || Boolean(data.distress), source: 'ai' };
    throw new Error('Bad shape');
  } catch {
    return { reply: ruleReply(last, state, distress), distress, source: 'rules' };
  }
}

function ruleReply(text, state, distress) {
  const t = text.toLowerCase();
  const ctx = searchContext(state);
  const apps = state.applications;
  if (distress) {
    return "I'm really sorry this is weighing on you. A job search after a layoff is genuinely hard, and it says nothing about your worth. If you're thinking about harming yourself, please reach out now to one of the resources below, or to someone you trust. When you're ready, I can help with one small, doable next step.";
  }
  if (/follow|haven'?t heard|ghost|no (reply|response)/.test(t)) {
    if (!ctx.followUpsDue.length) return "Nothing is overdue right now: no active application has gone 10 days without an update. I'll flag them on your dashboard as they come due.";
    return `You have ${ctx.followUpsDue.length} follow-up${ctx.followUpsDue.length > 1 ? 's' : ''} due: ${ctx.followUpsDue.join('; ')}. Start with the oldest. Open it and tap "Draft follow-up" for a ready-to-edit message.`;
  }
  if (/interview|prep|prepare/.test(t)) {
    const active = ctx.activeProcesses.filter((p) => /Interview/.test(p));
    return `${active.length ? `You're in process with ${active.join('; ')}. ` : ''}For each interview: write three short stories (a win, a conflict, a failure) using Situation–Action–Result, research the product and pick one improvement you'd make, and prepare two questions about how the team measures success.`;
  }
  if (/rate|working|stats|how am i doing|progress/.test(t)) {
    return `You've sent ${ctx.totals.applications} applications with a ${ctx.totals.responseRatePct}% response rate, ${ctx.totals.interviews} in interviews and ${ctx.totals.offers} offer${ctx.totals.offers === 1 ? '' : 's'}. ${ctx.totals.responseRatePct < 20 ? 'Responses are low, so try fewer, tailored applications and ask a mentor to review your résumé.' : 'That response rate is healthy; keep the pace and follow up on time.'}`;
  }
  if (/resume|résumé|cv/.test(t)) {
    return 'Lead each bullet with the result and a number ("cut invoice errors 30% by…"). Match the top 5 keywords from the job post in your summary and recent role. A mentor who made your switch can review it; see the Mentors page.';
  }
  if (/offer|negotiat|salary/.test(t)) {
    const offer = apps.find((a) => a.status === 'Offer');
    return `${offer ? `Congratulations on the ${offer.company} offer! ` : ''}Before you answer: ask for the full offer in writing, compare it with market ranges for the role and city, and counter once, politely, with a specific number and your reason. A short call usually works better than email.`;
  }
  const nba = nextBestAction(apps);
  return `Here's what I'd do next: ${nba.text} I can also help you prep for interviews, review your follow-ups, or look at how your search is going.`;
}
