// Business rules for volve. Pure functions with no React, so they can be unit-tested with `node --test`.

export const STATUSES = [
  'Saved',
  'Sent',
  'Viewed',
  'Recruiter Screen',
  'Interview Invitation',
  'Interviewing',
  'Offer',
  'Accepted',
  'Rejected',
  'Withdrawn',
  'No Response',
];

/** Visual group for each status (see UX/UI Design Spec → Status colors). */
export const STATUS_GROUP = {
  Saved: 'waiting',
  Sent: 'waiting',
  Viewed: 'waiting',
  'No Response': 'waiting',
  'Recruiter Screen': 'active',
  'Interview Invitation': 'active',
  Interviewing: 'active',
  Offer: 'positive',
  Accepted: 'positive',
  Rejected: 'closed',
  Withdrawn: 'closed',
};

/** Forward order used by the status-lock rule. Rejected and Withdrawn are terminal and always allowed. */
export const FORWARD_ORDER = [
  'Saved',
  'Sent',
  'Viewed',
  'Recruiter Screen',
  'Interview Invitation',
  'Interviewing',
  'Offer',
  'Accepted',
];

/** Statuses that are still waiting on the employer, so a follow-up can make sense. */
export const FOLLOW_UP_STATUSES = ['Sent', 'Viewed', 'Recruiter Screen', 'Interview Invitation', 'Interviewing'];

export const FOLLOW_UP_DAYS = 10;
export const NO_RESPONSE_DAYS = 45;
export const CONFIDENCE_THRESHOLD = 0.8;

const DAY = 24 * 60 * 60 * 1000;

export function isValidStatus(s) {
  return STATUSES.includes(s);
}

export function daysBetween(fromIso, now = new Date()) {
  if (!fromIso) return 0;
  const from = new Date(fromIso);
  return Math.max(0, Math.floor((startOfDay(now) - startOfDay(from)) / DAY));
}

function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
}

/** Days since the last thing happened on an application (status change or follow-up). */
export function daysSinceActivity(app, now = new Date()) {
  const last = latest(app.lastUpdateAt, app.lastFollowUpAt);
  return daysBetween(last, now);
}

function latest(a, b) {
  if (!a) return b;
  if (!b) return a;
  return new Date(a) > new Date(b) ? a : b;
}

/** PRD F4: active status, 10+ days without activity, not snoozed, not dismissed. */
export function isFollowUpDue(app, now = new Date()) {
  if (!FOLLOW_UP_STATUSES.includes(app.status)) return false;
  if (app.followUpDismissed) return false;
  if (app.snoozedUntil && new Date(app.snoozedUntil) > now) return false;
  return daysSinceActivity(app, now) >= FOLLOW_UP_DAYS;
}

/** Follow-ups that will become due within `withinDays` (for the "coming up" list). */
export function isFollowUpSoon(app, now = new Date(), withinDays = 3) {
  if (!FOLLOW_UP_STATUSES.includes(app.status) || app.followUpDismissed) return false;
  if (isFollowUpDue(app, now)) return false;
  const d = daysSinceActivity(app, now);
  return d >= FOLLOW_UP_DAYS - withinDays;
}

/**
 * Status-lock rule (PRD F2/F3): once the user sets a status by hand, AI may only move it forward.
 * Terminal statuses (Rejected, Withdrawn) are always allowed because they are real outcomes.
 */
export function canAIChangeStatus(app, nextStatus) {
  if (!isValidStatus(nextStatus)) return false;
  if (!app || !app.statusLocked) return true;
  if (nextStatus === 'Rejected' || nextStatus === 'Withdrawn') return true;
  const cur = FORWARD_ORDER.indexOf(app.status);
  const next = FORWARD_ORDER.indexOf(nextStatus);
  if (cur === -1 || next === -1) return false;
  return next > cur;
}

const COMPANY_SUFFIXES = /\b(inc|inc\.|llc|ltd|ltd\.|corp|corporation|co|co\.|company|group|plc|gmbh)\b\.?/gi;

export function normalizeCompany(name = '') {
  return name
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(COMPANY_SUFFIXES, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function roleWords(role = '') {
  const stop = new Set(['the', 'a', 'an', 'of', 'and', 'for', 'to', 'i', 'ii', 'iii', 'sr', 'jr', '-']);
  return new Set(
    role
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, ' ')
      .split(/\s+/)
      .filter((w) => w && !stop.has(w)),
  );
}

/** Find the application an email belongs to: same company, and roles overlap (or role unknown). */
export function findMatchingApplication(apps, { company, role }) {
  const target = normalizeCompany(company);
  if (!target) return null;
  const candidates = apps.filter((a) => {
    const c = normalizeCompany(a.company);
    return c && (c === target || c.includes(target) || target.includes(c));
  });
  if (candidates.length === 0) return null;
  if (candidates.length === 1 || !role) return candidates[0];
  const want = roleWords(role);
  let best = null;
  let bestScore = -1;
  for (const a of candidates) {
    const have = roleWords(a.role);
    let score = 0;
    for (const w of want) if (have.has(w)) score++;
    if (score > bestScore) {
      best = a;
      bestScore = score;
    }
  }
  return best;
}

/** Dashboard numbers. Response rate = applications that moved past Sent/Viewed ÷ all except Saved. */
export function summarize(apps, now = new Date()) {
  const tracked = apps.filter((a) => a.status !== 'Saved');
  const awaiting = tracked.filter((a) => ['Sent', 'Viewed', 'No Response'].includes(a.status));
  const responded = tracked.filter((a) => !['Sent', 'Viewed', 'No Response'].includes(a.status));
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const a of apps) byStatus[a.status] = (byStatus[a.status] || 0) + 1;
  const due = apps.filter((a) => isFollowUpDue(a, now));
  return {
    total: tracked.length,
    awaiting: awaiting.length,
    responded: responded.length,
    responseRate: tracked.length ? Math.round((responded.length / tracked.length) * 100) : 0,
    followUpsDue: due.length,
    interviews: apps.filter((a) => ['Interview Invitation', 'Interviewing'].includes(a.status)).length,
    offers: apps.filter((a) => ['Offer', 'Accepted'].includes(a.status)).length,
    byStatus,
  };
}

/**
 * North Star (PRD): % of tracked applications with a known status within 14 days of applying,
 * i.e. the first change after "Sent" happened within 14 days.
 */
export function northStar(apps) {
  const tracked = apps.filter((a) => a.status !== 'Saved' && a.appliedAt);
  if (!tracked.length) return 0;
  let known = 0;
  for (const a of tracked) {
    const firstUpdate = (a.history || []).find((h) => h.from && h.to !== 'Sent' && h.to !== 'Saved');
    if (firstUpdate && daysBetween(a.appliedAt, new Date(firstUpdate.at)) <= 14) known++;
  }
  return Math.round((known / tracked.length) * 100);
}

/** The single most useful next step, used by the dashboard's "Next best action" line. */
export function nextBestAction(apps, now = new Date()) {
  const due = apps
    .filter((a) => isFollowUpDue(a, now))
    .sort((a, b) => daysSinceActivity(b, now) - daysSinceActivity(a, now));
  if (due.length) {
    const a = due[0];
    return {
      kind: 'follow-up',
      appId: a.id,
      text: `Follow up with ${a.company} first: ${daysSinceActivity(a, now)} days with no reply on your ${a.role} application.`,
    };
  }
  const interview = apps.find((a) => a.status === 'Interview Invitation');
  if (interview) {
    return {
      kind: 'interview',
      appId: interview.id,
      text: `Reply to ${interview.company}'s interview invitation and pick a time slot.`,
    };
  }
  const saved = apps.filter((a) => a.status === 'Saved');
  if (saved.length) {
    return { kind: 'saved', appId: saved[0].id, text: `You have ${saved.length} saved job${saved.length > 1 ? 's' : ''} to apply to.` };
  }
  return { kind: 'jobs', text: 'Nothing urgent. Browse fresh jobs posted in the last 48 hours.' };
}
