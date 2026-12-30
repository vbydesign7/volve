// Recruiter portal logic: pipeline stages, candidates for one company, metrics and direct messages. Pure and unit-tested.
import { normalizeCompany, daysBetween } from './rules.js';
import { seekerBuckets } from './state.js';

/** Board columns and the job-seeker statuses each one covers. Moving a card sets the first status of the column. */
export const STAGES = [
  { id: 'applied', label: 'Applied', statuses: ['Viewed', 'Sent'] },
  { id: 'screen', label: 'Screen', statuses: ['Recruiter Screen'] },
  { id: 'interview', label: 'Interview', statuses: ['Interviewing', 'Interview Invitation'] },
  { id: 'offer', label: 'Offer', statuses: ['Offer', 'Accepted'] },
  { id: 'closed', label: 'Closed', statuses: ['Rejected', 'Withdrawn', 'No Response'] },
];
export const stageOf = (status) => (STAGES.find((s) => s.statuses.includes(status)) || STAGES[0]).id;
export const statusForStage = (stageId) => STAGES.find((s) => s.id === stageId).statuses[0];
export const isOpen = (c) => stageOf(c.status) !== 'closed' && c.status !== 'Accepted';
export const isWaiting = (c, now = new Date()) => isOpen(c) && daysBetween(c.updatedAt, now) >= 10;

/** Everyone who applied to this company: volve. members (status only) plus sample applicants. */
export function companyCandidates(state, company) {
  const members = seekerBuckets(state).flatMap(({ email, account, data }) =>
    data.applications
      .filter((a) => normalizeCompany(a.company) === normalizeCompany(company) && a.status !== 'Saved')
      .map((a) => ({
        id: `${email}:${a.id}`, appId: a.id, email, key: email, name: account.name, role: a.role, status: a.status,
        appliedAt: a.appliedAt, updatedAt: a.lastUpdateAt || a.appliedAt, location: account.location || '',
        headline: account.headline || 'volve. member', skills: account.skills || [], photo: account.photo || null, source: 'volve',
      })),
  );
  const samples = state.candidates.map((c) => ({ ...c, key: `cand:${c.id}`, source: 'sample' }));
  return [...members, ...samples].sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt));
}

/** Numbers for Home and Insights. */
export function recruiterMetrics(cands, jobs = [], now = new Date()) {
  const open = cands.filter(isOpen);
  const waiting = cands.filter((c) => isWaiting(c, now));
  const total = cands.length;
  const updated14 = cands.filter((c) => !(isOpen(c) && daysBetween(c.updatedAt, now) > 14)).length;
  const responses = cands.filter((c) => c.status !== 'Sent' && c.updatedAt && c.appliedAt).map((c) => Math.max(0, (new Date(c.updatedAt) - new Date(c.appliedAt)) / 864e5));
  const funnel = STAGES.map((s) => ({ ...s, count: cands.filter((c) => stageOf(c.status) === s.id).length }));
  const offers = cands.filter((c) => ['Offer', 'Accepted'].includes(c.status)).length;
  const accepted = cands.filter((c) => c.status === 'Accepted').length;
  return {
    total, open: open.length, waiting: waiting.length,
    newThisWeek: cands.filter((c) => daysBetween(c.appliedAt, now) <= 7).length,
    responsiveRate: total ? Math.round((updated14 / total) * 100) : 100,
    avgFirstResponseDays: responses.length ? Math.round((responses.reduce((a, b) => a + b, 0) / responses.length) * 10) / 10 : null,
    funnel, offers, accepted,
    perJob: jobs.map((j) => ({ ...j, applicants: cands.filter((c) => c.role === j.title).length })),
  };
}
export const BADGE_THRESHOLD = 80;

/** Direct messages between any two people. Conversation key is the two party keys, sorted, joined by "|". */
export const convKey = (a, b) => [a, b].sort().join('|');
export function conversationsFor(convs, me) {
  return Object.entries(convs)
    .filter(([k]) => k.split('|').includes(me))
    .map(([k, c]) => {
      // readBy counts how many messages each person has seen, so unread never depends on clock precision.
      const unread = c.messages.slice(c.readBy?.[me] || 0).filter((m) => m.from !== me).length;
      return { key: k, other: c.parties.find((p) => p.key !== me) || c.parties[0], messages: c.messages, last: c.messages.at(-1), unread };
    })
    .sort((a, b) => new Date(b.last?.at || 0) - new Date(a.last?.at || 0));
}

/** A short, respectful decline. Recruiters can edit it before sending. */
export const declineTemplate = (company, role) =>
  `Thank you for applying for the ${role} role at ${company} and for your time. We've decided to move forward with other candidates for this position. We appreciated learning about your experience and would welcome your application for future roles.`;
