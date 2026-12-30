import test from 'node:test';
import assert from 'node:assert/strict';
import { reducer, seedDemo, setSampleBuilder, seekerBuckets, exportData, EMPTY, DEMO_EMAILS } from '../src/lib/state.js';

// Tiny stand-in for seed.js so the test doesn't depend on the JSON files.
setSampleBuilder(() => ({
  applications: [{ id: 'a1', company: 'Cedar Financial', role: 'Analyst', status: 'Sent', history: [], appliedAt: new Date().toISOString(), lastUpdateAt: new Date().toISOString() }],
  recruiters: [], emails: [{ id: 'e1', state: 'needs_review', parsed: { confidence: 0.4 } }], feedback: [],
}));

const run = (state, ...actions) => actions.reduce(reducer, state);

test('a fresh browser has the four demo accounts with hashed passwords', () => {
  const s = seedDemo(EMPTY);
  for (const role of ['seeker', 'mentor', 'recruiter', 'admin']) {
    const acct = s.accounts[DEMO_EMAILS[role]];
    assert.equal(acct.role, role);
    assert.match(acct.pwHash, /^[0-9a-f]{64}$/);
    assert.ok(!('password' in acct));
  }
});

test('each job seeker sees only their own applications', () => {
  let s = run(seedDemo(EMPTY), { type: 'LOG_IN', email: DEMO_EMAILS.seeker });
  assert.equal(s.applications.length, 1);
  s = run(s, { type: 'LOG_OUT' }, { type: 'SIGN_UP', role: 'seeker', name: 'Sam Lee', email: 'sam@example.com', withSample: false, pwHash: 'x' });
  assert.equal(s.applications.length, 0, 'new seeker starts empty');
  s = run(s, { type: 'ADD_APPLICATION', app: { company: 'Nimbus Cloud', role: 'PM', status: 'Sent' } });
  s = run(s, { type: 'LOG_OUT' }, { type: 'LOG_IN', email: DEMO_EMAILS.seeker });
  assert.deepEqual(s.applications.map((a) => a.company), ['Cedar Financial'], 'Alex never sees Sam’s data');
  s = run(s, { type: 'LOG_OUT' }, { type: 'LOG_IN', email: 'sam@example.com' });
  assert.deepEqual(s.applications.map((a) => a.company), ['Nimbus Cloud'], 'Sam’s data is still there');
});

test('other roles carry no job-seeker data', () => {
  for (const role of ['mentor', 'recruiter', 'admin']) {
    const s = run(seedDemo(EMPTY), { type: 'LOG_IN', email: DEMO_EMAILS.seeker }, { type: 'LOG_OUT' }, { type: 'LOG_IN', email: DEMO_EMAILS[role] });
    assert.equal(s.user.role, role);
    assert.equal(s.applications.length, 0);
    assert.equal(s.emails.length, 0);
  }
});

test('a recruiter status update reaches only that seeker', () => {
  let s = run(seedDemo(EMPTY), { type: 'LOG_IN', email: DEMO_EMAILS.recruiter });
  const [b] = seekerBuckets(s);
  s = run(s, { type: 'ON_BEHALF', email: b.email, action: { type: 'SET_STATUS', id: 'a1', status: 'Recruiter Screen', by: 'recruiter' } });
  s = run(s, { type: 'LOG_OUT' }, { type: 'LOG_IN', email: DEMO_EMAILS.seeker });
  assert.equal(s.applications[0].status, 'Recruiter Screen');
  assert.equal(s.applications[0].history.at(-1).by, 'recruiter');
});

test('data export contains only the signed-in account', () => {
  const s = run(seedDemo(EMPTY), { type: 'LOG_IN', email: DEMO_EMAILS.seeker });
  const out = JSON.parse(exportData(s));
  assert.equal(out.user.email, DEMO_EMAILS.seeker);
  assert.ok(!('pwHash' in out.user) && !('accounts' in out) && !('vault' in out));
});

test('deleting an account removes its data and login', () => {
  let s = run(seedDemo(EMPTY), { type: 'LOG_IN', email: DEMO_EMAILS.seeker }, { type: 'DELETE_ACCOUNT' });
  assert.equal(s.user, null);
  assert.ok(!s.accounts[DEMO_EMAILS.seeker] && !s.vault[DEMO_EMAILS.seeker]);
  assert.ok(s.accounts[DEMO_EMAILS.mentor], 'other accounts stay');
});

import { encouragementFor, ENCOURAGEMENTS } from '../src/lib/encouragement.js';

test('the home page message changes on every login', () => {
  let s = run(seedDemo(EMPTY), { type: 'LOG_IN', email: DEMO_EMAILS.seeker });
  const first = encouragementFor(s.user.loginCount);
  s = run(s, { type: 'LOG_OUT' }, { type: 'LOG_IN', email: DEMO_EMAILS.seeker });
  const second = encouragementFor(s.user.loginCount);
  assert.notEqual(first, second);
  assert.equal(s.accounts[DEMO_EMAILS.seeker].loginCount, 2, 'count is kept on the account');
  for (let i = 1; i <= ENCOURAGEMENTS.length * 2; i++) assert.notEqual(encouragementFor(i), encouragementFor(i + 1));
});

test('session seats and messages belong to one job seeker', () => {
  let s = run(seedDemo(EMPTY), { type: 'LOG_IN', email: DEMO_EMAILS.seeker }, { type: 'RSVP_SESSION', id: 's1' }, { type: 'SEND_MESSAGE', channel: 'dm:n3', text: 'Hi Carlos' });
  assert.deepEqual(s.sessions, ['s1']);
  assert.equal(s.messages['dm:n3'][0].text, 'Hi Carlos');
  s = run(s, { type: 'LOG_OUT' }, { type: 'SIGN_UP', role: 'seeker', name: 'Sam Lee', email: 'sam@example.com', withSample: false, pwHash: 'x' });
  assert.deepEqual(s.sessions, []);
  assert.deepEqual(s.messages, {});
  s = run(s, { type: 'LOG_OUT' }, { type: 'LOG_IN', email: DEMO_EMAILS.seeker }, { type: 'CANCEL_SESSION', id: 's1' });
  assert.deepEqual(s.sessions, []);
  assert.equal(s.messages['dm:n3'].length, 1);
});
