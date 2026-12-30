import test from 'node:test';
import assert from 'node:assert/strict';
import { matchMentors, requestSummary } from '../src/lib/mentorship.js';
import { threadFor, unreadCount, dmList } from '../src/lib/messages.js';

const mentors = [
  { id: 'm1', name: 'Renee', type: 'near-peer', fields: ['Product management', 'Operations'], previousRole: 'Billing Operations Analyst', rating: 4.9 },
  { id: 'm3', name: 'Linda', type: 'senior', fields: ['Product management'], previousRole: 'Senior PM', rating: 4.9 },
  { id: 'm4', name: 'Diego', type: 'near-peer', fields: ['Operations'], previousRole: 'Quote-to-Cash Analyst', rating: 4.7 },
];

test('mentors are matched by the field asked for', () => {
  assert.deepEqual(matchMentors(mentors, { field: 'Operations' }).map((m) => m.id).sort(), ['m1', 'm4']);
  assert.deepEqual(matchMentors(mentors, { field: 'Marketing' }), []);
});

test('preference and a shared background rank a mentor higher', () => {
  const r = matchMentors(mentors, { field: 'Product management', currentRole: 'Billing Analyst', mentorType: 'any' });
  assert.equal(r[0].id, 'm1');
  const senior = matchMentors(mentors, { field: 'Product management', currentRole: '', mentorType: 'senior' });
  assert.equal(senior[0].id, 'm3');
});

test('request summary shows the field first', () => {
  assert.match(requestSummary({ field: 'UX & design', goal: 'Build a portfolio' }), /^Field: UX & design\nGoal: Build a portfolio$/);
});

test('threads merge shared history with my messages; unread skips my own', () => {
  const now = Date.parse('2026-12-29T12:00:00Z');
  const seed = [{ channel: 'general', from: 'n1', minutesAgo: 60, text: 'hi' }, { channel: 'dm:n2', from: 'n2', minutesAgo: 5, text: 'hey' }];
  const mine = { general: [{ id: 'x', from: 'me', text: 'hello', at: new Date(now - 30 * 60000).toISOString() }] };
  assert.deepEqual(threadFor('general', seed, mine, now).map((m) => m.text), ['hi', 'hello']);
  assert.equal(unreadCount('general', seed, mine, {}, now), 1);
  assert.equal(unreadCount('general', seed, mine, { general: new Date(now).toISOString() }, now), 0);
  assert.deepEqual(dmList(seed, { 'dm:n5': [] }, ['n3']).sort(), ['n2', 'n3', 'n5']);
});
