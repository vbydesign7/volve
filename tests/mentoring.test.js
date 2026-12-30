import test from 'node:test';
import assert from 'node:assert/strict';
import { etInstant, upcomingSlots, canJoinRoom, joinWindow, jitsiUrl, oneToOneRoom, groupRoom, mentorImpact, allGroupSessions } from '../src/lib/mentoring.js';
import { reducer, seedDemo, setSampleBuilder, EMPTY, DEMO_EMAILS } from '../src/lib/state.js';

setSampleBuilder(() => ({ applications: [], recruiters: [], emails: [], feedback: [] }));
const run = (s, ...a) => a.reduce(reducer, s);

test('Eastern wall-clock times convert correctly in winter and summer', () => {
  assert.equal(etInstant(2026, 12, 31, 20, 0).toISOString(), '2027-01-01T01:00:00.000Z');
  assert.equal(etInstant(2027, 7, 1, 18, 0).toISOString(), '2027-07-01T22:00:00.000Z');
});

test('open slots come from weekly hours and skip booked times', () => {
  const from = new Date('2026-12-28T12:00:00Z'); // a Monday
  const slots = upcomingSlots([{ day: 2, start: '18:00', end: '19:00' }], { from, days: 7 });
  assert.deepEqual(slots, ['2026-12-29T23:00:00.000Z', '2026-12-29T23:30:00.000Z']);
  const left = upcomingSlots([{ day: 2, start: '18:00', end: '19:00' }], { from, days: 7, booked: ['2026-12-29T23:00:00.000Z'] });
  assert.deepEqual(left, ['2026-12-29T23:30:00.000Z']);
});

test('join window opens 15 minutes early and closes at the end', () => {
  const start = '2026-12-31T20:00:00-05:00';
  assert.equal(joinWindow(start, 60, new Date('2026-12-31T19:30:00-05:00')), 'early');
  assert.equal(joinWindow(start, 60, new Date('2026-12-31T19:50:00-05:00')), 'open');
  assert.equal(joinWindow(start, 60, new Date('2026-12-31T21:30:00-05:00')), 'ended');
});

test('Jitsi rooms are stable per session and include the display name', () => {
  const a = jitsiUrl('gs-s1', 'Alex Rivera');
  assert.equal(a, jitsiUrl('gs-s1', 'Alex Rivera'));
  assert.notEqual(a.split('#')[0], jitsiUrl('gs-s2').split('#')[0]);
  assert.match(a, /^https:\/\/meet\.jit\.si\/volve-gss1-[a-z0-9]+#/);
  assert.match(decodeURIComponent(a), /displayName="Alex Rivera"/);
});

test('accept books a session; only that mentor and mentee can join the room', () => {
  let s = run(seedDemo(EMPTY), { type: 'LOG_IN', email: DEMO_EMAILS.seeker },
    { type: 'REQUEST_MENTOR', mentorId: 'm1', message: 'help', details: { field: 'Product management', goal: 'Build a case study' } });
  const req = s.mentorRequests[0];
  s = run(s, { type: 'LOG_OUT' }, { type: 'LOG_IN', email: DEMO_EMAILS.mentor },
    { type: 'MENTOR_RESPOND', id: req.id, state: 'accepted', sessionAt: '2027-01-05T23:00:00.000Z', minutes: 30 });
  const ms = s.mentorships[req.id];
  assert.equal(ms.sessions.length, 1);
  assert.equal(ms.goals[0].text, 'Build a case study');
  const room = oneToOneRoom(req.id, ms.sessions[0].id);
  assert.equal(canJoinRoom(room, { user: s.user, state: s }), true, 'mentor');
  assert.equal(canJoinRoom(room, { user: { ...s.accounts[DEMO_EMAILS.seeker] }, state: s }), true, 'mentee');
  assert.equal(canJoinRoom(room, { user: s.accounts[DEMO_EMAILS.recruiter], state: s }), false, 'recruiter');
  assert.equal(canJoinRoom(room, { user: { role: 'seeker', email: 'other@example.com' }, state: s }), false, 'another seeker');
  s = run(s, { type: 'ADD_MENTOR_NOTE', id: req.id, text: 'Great first session' }, { type: 'SESSION_STATUS', id: req.id, sessionId: ms.sessions[0].id, status: 'done' }, { type: 'MENTORSHIP_UPDATE', id: req.id, fields: { hired: true } });
  const impact = mentorImpact(s, 'm1');
  assert.equal(impact.held, 1);
  assert.equal(impact.hired, 1);
});

test('declining passes the request back to matching', () => {
  let s = run(seedDemo(EMPTY), { type: 'LOG_IN', email: DEMO_EMAILS.seeker }, { type: 'REQUEST_MENTOR', mentorId: 'm1', message: 'x', details: { field: 'Operations' } });
  s = run(s, { type: 'MENTOR_RESPOND', id: s.mentorRequests[0].id, state: 'declined', reply: 'Not a fit', rematch: true });
  assert.equal(s.mentorRequests.length, 2);
  assert.equal(s.mentorRequests[1].state, 'matching');
  assert.deepEqual(s.mentorRequests[1].declinedBy, ['m1']);
});

test('group rooms: host and people with a seat may join', () => {
  let s = run(seedDemo(EMPTY), { type: 'LOG_IN', email: DEMO_EMAILS.mentor },
    { type: 'PROPOSE_GROUP_SESSION', session: { mentorId: 'm1', title: 'Ops to product Q&A', topic: 'Career switch', start: '2027-01-20T00:00:00.000Z', minutes: 45, capacity: 10, description: 'Questions welcome' } });
  const all = allGroupSessions([], s.mentorSessions, [{ id: 'm1', name: 'Renee Alvarez', currentRole: 'PM' }]);
  const room = groupRoom(all[0].id);
  assert.equal(all[0].host.name, 'Renee Alvarez');
  assert.equal(canJoinRoom(room, { user: s.user, state: s, groupSessions: all }), true);
  s = run(s, { type: 'LOG_OUT' }, { type: 'LOG_IN', email: DEMO_EMAILS.seeker });
  assert.equal(canJoinRoom(room, { user: s.user, state: s, groupSessions: all }), false, 'no seat yet');
  s = run(s, { type: 'RSVP_SESSION', id: all[0].id });
  assert.equal(canJoinRoom(room, { user: s.user, state: s, groupSessions: all }), true, 'after reserving');
});

import { conversationsFor, convKey } from '../src/lib/recruiting.js';

test('mentor reschedules and messages the mentee on a private line', () => {
  let s = run(seedDemo(EMPTY), { type: 'LOG_IN', email: DEMO_EMAILS.seeker }, { type: 'REQUEST_MENTOR', mentorId: 'm1', message: 'x', details: { field: 'Product management' } });
  const id = s.mentorRequests[0].id;
  s = run(s, { type: 'LOG_OUT' }, { type: 'LOG_IN', email: DEMO_EMAILS.mentor }, { type: 'MENTOR_RESPOND', id, state: 'accepted', sessionAt: '2027-01-05T23:00:00.000Z' });
  const sid = s.mentorships[id].sessions[0].id;
  s = run(s, { type: 'RESCHEDULE_SESSION', id, sessionId: sid, at: '2027-01-07T23:00:00.000Z' },
    { type: 'SEND_DIRECT', to: { key: DEMO_EMAILS.seeker, name: 'Alex Rivera', role: 'Mentee' }, text: 'Moved to Thursday' });
  assert.equal(s.mentorships[id].sessions[0].at, '2027-01-07T23:00:00.000Z');
  assert.equal(s.mentorships[id].sessions[0].rescheduledFrom, '2027-01-05T23:00:00.000Z');
  s = run(s, { type: 'LOG_OUT' }, { type: 'LOG_IN', email: DEMO_EMAILS.seeker });
  const [c] = conversationsFor(s.conversations, DEMO_EMAILS.seeker);
  assert.equal(c.key, convKey(DEMO_EMAILS.seeker, DEMO_EMAILS.mentor));
  assert.equal(c.other.role, 'Mentor');
  assert.equal(c.unread, 1);
  assert.equal(conversationsFor(s.conversations, DEMO_EMAILS.recruiter).length, 0, 'nobody else can see it');
});
