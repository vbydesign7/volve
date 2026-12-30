// Job tracker logic: work type, match rate and chance of hearing back.
// Pure functions (no React, no JSON imports) so they are unit-tested in tests/matching.test.js.
import { normalizeCompany } from './rules.js';

export const WORK_TYPES = ['Remote', 'Hybrid', 'In office'];

/** "Remote (US)" → Remote, "Tampa, FL (hybrid)" → Hybrid, anything else → In office. An explicit value wins. */
export function workTypeOf(item = {}) {
  if (WORK_TYPES.includes(item.workType)) return item.workType;
  const loc = (item.location || '').toLowerCase();
  if (item.remote === true || /remote/.test(loc)) return 'Remote';
  if (/hybrid/.test(loc)) return 'Hybrid';
  return loc ? 'In office' : '';
}

const STOP = new Set(['and', 'the', 'for', 'with', 'of', 'to', 'in', 'a', 'an', 'senior', 'sr', 'jr', 'ii', 'iii']);
const words = (s = '') => s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w));
const city = (loc = '') => loc.toLowerCase().split('(')[0].split(',')[0].trim();

/**
 * Match rate (0–100) between a job and the job seeker's profile, with the reasons behind it.
 *  - Role fit (up to 60): share of target-role words found in the job title.
 *  - Industry and skills (up to 15): industry or target words found in the job's tags.
 *  - Location (up to 15): remote, or the same city as the job seeker.
 *  - Freshness (up to 10): posted in the last 48 hours.
 */
export function matchRate(job, user = {}) {
  const want = words(user.targetRole);
  const title = words(job.title);
  const reasons = [];
  let score = 0;

  if (want.length) {
    const hits = want.filter((w) => title.includes(w)).length;
    const role = Math.round((hits / want.length) * 60);
    score += role;
    if (hits === want.length) reasons.push('Title matches your target role');
    else if (hits) reasons.push(`Title shares ${hits} of ${want.length} words with your target role`);
  }

  const tags = (job.tags || []).map((t) => t.toLowerCase());
  const extra = [...words(user.industry), ...want];
  if (extra.some((w) => tags.some((t) => t.includes(w)))) {
    score += 15;
    reasons.push('Industry or skills overlap');
  }

  const type = workTypeOf(job);
  if (type === 'Remote') {
    score += 15;
    reasons.push('Remote');
  } else if (user.location && city(job.location) === city(user.location)) {
    score += 15;
    reasons.push(`In ${job.location.split('(')[0].trim()}, where you are`);
  } else if (type === 'Hybrid') {
    score += 5;
  }

  const hours = job.postedHoursAgo ?? 999;
  if (hours <= 48) {
    score += 10;
    reasons.push('Posted in the last 48 hours');
  } else if (hours <= 168) score += 5;

  return { score: Math.min(100, score), reasons };
}

/**
 * Chance of hearing back: a plain label from match rate and how fresh the posting is.
 * Early applicants are seen first, so a strong match posted recently is "High".
 */
export function responseChance(job, user = {}) {
  const { score } = matchRate(job, user);
  const hours = job.postedHoursAgo ?? 999;
  const fresh = hours <= 48 ? 1 : hours <= 168 ? 0.5 : 0;
  const value = score / 100 * 0.75 + fresh * 0.25;
  return value >= 0.65 ? 'High' : value >= 0.4 ? 'Medium' : 'Low';
}

const jobKey = (company, title) => `${normalizeCompany(company)}|${(title || '').trim().toLowerCase()}`;

/** The application that came from this job, if any (linked by jobId, or same company and title). */
export function applicationForJob(job, apps) {
  return apps.find((a) => (a.jobId && a.jobId === job.id) || jobKey(a.company, a.role) === jobKey(job.company, job.title)) || null;
}

/**
 * Split for the General view: jobs applied to (any status except Saved) and open jobs not yet applied to,
 * best match first. Saved jobs stay in Open jobs, marked as saved.
 */
export function splitTracker(jobs, apps, user) {
  const applied = apps
    .filter((a) => a.status !== 'Saved')
    .sort((a, b) => new Date(b.appliedAt || b.createdAt) - new Date(a.appliedAt || a.createdAt));
  const open = jobs
    .map((j) => ({ job: j, app: applicationForJob(j, apps) }))
    .filter(({ app }) => !app || app.status === 'Saved')
    .map(({ job, app }) => ({ ...job, saved: Boolean(app), savedAppId: app?.id || null, match: matchRate(job, user), chance: responseChance(job, user) }))
    .sort((a, b) => b.match.score - a.match.score || a.postedHoursAgo - b.postedHoursAgo);
  return { applied, open };
}
