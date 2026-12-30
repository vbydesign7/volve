import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES, stageOf, statusForStage, isWaiting, companyCandidates, recruiterMetrics, conversationsFor, convKey, declineTemplate } from '../src/lib/recruiting.js';
import { reducer, seedDemo, setSampleBuilder, EMPTY, DEMO_EMAILS } from '../src/lib/state.js';

const iso = (daysAgo) => new Date(Date.now() - daysAgo * 864e5).toISOString();
setSampleBuilder(() => ({
  applications: [{ id: 'a1', company: 'Cedar Financial', role: 'Business Systems Analyst', status: 'Sent', history: [], appliedAt: iso(14), lastUpdateAt: iso(14), createdAt: iso(14) }],
  recruiters: [], emails: [], feedback: [],
}));
const run = (s, ...a) => a.reduce(reducer, s);

test('every job-seeker status belongs to exactly one board column', () => {
  const all = STAGES.flatMap((s) => s.statuses);
  assert.equal(new Set(all).size, all.length);
  assert.equal(stageOf('Interview Invitation'), 'interview');
  assert.equal(statusForStage('closed'), 'Rejected');
  assert.equal(stageOf(statusForStage('screen')), 'screen');
});

test('the recruiter sees volve. members who applied to their company, plus applicants', () => {
  let s = run(seedDemo(EMPTY), { type: 'LOG_IN', email: DEMO_EMAILS.recruiter }, { type: 'SEED_CANDIDATES', candidates: [{ id: 'c1', name: 'Jamie', role: 'Product Analyst', status: 'Viewed', appliedAt: iso(3), updatedAt: iso(1) }] });
  const cands = companyCandidates(s, 'Cedar Financial');
  assert.deepEqual(cands.map((c) => c.source).sort(), ['sample', 'volve']);
  const alex = cands.find((c) => c.source === 'volve');
  assert.equal(alex.name, 'Alex Rivera');
  assert.ok(isWaiting(alex), '14 days without an update');
  const m = recruiterMetrics(cands, [{ id: 'j', title: 'Product Analyst' }]);
  assert.equal(m.waiting, 1);
  assert.equal(m.responsiveRate, 100, 'only updates older than 14 days count against the badge');
  assert.equal(m.perJob[0].applicants, 1);
});

test('close the loop: decline + message reach the job seeker', () => {
  let s = run(seedDemo(EMPTY), { type: 'LOG_IN', email: DEMO_EMAILS.recruiter });
  const alex = companyCandidates(s, 'Cedar Financial').find((c) => c.source === 'volve');
  const text = declineTemplate('Cedar Financial', alex.role);
  s = run(s,
    { type: 'ON_BEHALF', email: alex.email, action: { type: 'SET_STATUS', id: alex.appId, status: 'Rejected', by: 'recruiter' } },
    { type: 'SEND_DIRECT', to: { key: alex.key, name: alex.name, role: alex.headline }, text });
  assert.equal(conversationsFor(s.conversations, DEMO_EMAILS.recruiter)[0].unread, 0, 'sender has read their own message');
  s = run(s, { type: 'LOG_OUT' }, { type: 'LOG_IN', email: DEMO_EMAILS.seeker });
  assert.equal(s.applications[0].status, 'Rejected');
  assert.equal(s.applications[0].history.at(-1).by, 'recruiter');
  const inbox = conversationsFor(s.conversations, DEMO_EMAILS.seeker);
  assert.equal(inbox[0].unread, 1);
  assert.match(inbox[0].messages[0].text, /Business Systems Analyst role at Cedar Financial/);
  s = run(s, { type: 'MARK_CONV_READ', key: convKey(DEMO_EMAILS.seeker, DEMO_EMAILS.recruiter) }, { type: 'SEND_DIRECT', to: inbox[0].other, text: 'Thank you for letting me know.' });
  s = run(s, { type: 'LOG_OUT' }, { type: 'LOG_IN', email: DEMO_EMAILS.recruiter });
  assert.equal(conversationsFor(s.conversations, DEMO_EMAILS.recruiter)[0].unread, 1, 'recruiter sees the reply');
});

test('closing a job keeps it but hides it; reopening brings it back', () => {
  let s = run(seedDemo(EMPTY), { type: 'LOG_IN', email: DEMO_EMAILS.recruiter }, { type: 'SEED_COMPANY_JOBS', company: 'Cedar Financial', jobs: [{ id: 'j1', title: 'Product Analyst', company: 'Cedar Financial' }] });
  s = run(s, { type: 'SEED_COMPANY_JOBS', company: 'Cedar Financial', jobs: [{ id: 'j2' }] });
  assert.equal(s.recruiterJobs.length, 1, 'seeding happens once');
  s = run(s, { type: 'CLOSE_JOB', id: 'j1' });
  assert.equal(s.recruiterJobs[0].closed, true);
  s = run(s, { type: 'REOPEN_JOB', id: 'j1' });
  assert.equal(s.recruiterJobs[0].closed, false);
});
