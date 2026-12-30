import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isFollowUpDue, canAIChangeStatus, findMatchingApplication, summarize, normalizeCompany, northStar, daysBetween,
} from '../src/lib/rules.js';

const now = new Date('2027-01-20T12:00:00Z');
const daysAgo = (n) => new Date(now.getTime() - n * 864e5).toISOString();

test('follow-up is due after 10 days on an active status', () => {
  assert.equal(isFollowUpDue({ status: 'Sent', lastUpdateAt: daysAgo(10) }, now), true);
  assert.equal(isFollowUpDue({ status: 'Sent', lastUpdateAt: daysAgo(9) }, now), false);
});

test('follow-up is not due for closed or offer statuses', () => {
  for (const status of ['Rejected', 'Withdrawn', 'Offer', 'Accepted', 'Saved']) {
    assert.equal(isFollowUpDue({ status, lastUpdateAt: daysAgo(30) }, now), false, status);
  }
});

test('snooze and recent follow-up delay the reminder', () => {
  assert.equal(isFollowUpDue({ status: 'Viewed', lastUpdateAt: daysAgo(20), snoozedUntil: daysAgo(-2) }, now), false);
  assert.equal(isFollowUpDue({ status: 'Viewed', lastUpdateAt: daysAgo(20), lastFollowUpAt: daysAgo(3) }, now), false);
  assert.equal(isFollowUpDue({ status: 'Viewed', lastUpdateAt: daysAgo(20), lastFollowUpAt: daysAgo(11) }, now), true);
});

test('status lock: AI may only move forward, but rejection is always allowed', () => {
  const locked = { status: 'Interviewing', statusLocked: true };
  assert.equal(canAIChangeStatus(locked, 'Viewed'), false);
  assert.equal(canAIChangeStatus(locked, 'Offer'), true);
  assert.equal(canAIChangeStatus(locked, 'Rejected'), true);
  assert.equal(canAIChangeStatus({ status: 'Interviewing' }, 'Viewed'), true);
  assert.equal(canAIChangeStatus(locked, 'Made Up'), false);
});

test('company names normalize suffixes and punctuation', () => {
  assert.equal(normalizeCompany('Harbor & Pine, Inc.'), 'harbor and pine');
  assert.equal(normalizeCompany('Northwind Labs LLC'), 'northwind labs');
});

test('matching picks the application with the closest role at the same company', () => {
  const apps = [
    { id: 1, company: 'Northwind Labs', role: 'Business Analyst' },
    { id: 2, company: 'Northwind Labs Inc', role: 'Associate Product Manager' },
    { id: 3, company: 'Cedar Financial', role: 'Product Analyst' },
  ];
  assert.equal(findMatchingApplication(apps, { company: 'northwind labs', role: 'Product Manager' }).id, 2);
  assert.equal(findMatchingApplication(apps, { company: 'Cedar Financial' }).id, 3);
  assert.equal(findMatchingApplication(apps, { company: 'Unknown Co' }), null);
});

test('summary counts and response rate exclude Saved', () => {
  const apps = [
    { status: 'Saved' }, { status: 'Sent' }, { status: 'Viewed' },
    { status: 'Interviewing' }, { status: 'Rejected' },
  ];
  const s = summarize(apps, now);
  assert.equal(s.total, 4);
  assert.equal(s.awaiting, 2);
  assert.equal(s.responseRate, 50);
});

test('north star counts first update within 14 days of applying', () => {
  const apps = [
    { status: 'Rejected', appliedAt: daysAgo(30), history: [{ from: null, to: 'Sent', at: daysAgo(30) }, { from: 'Sent', to: 'Rejected', at: daysAgo(20) }] },
    { status: 'Sent', appliedAt: daysAgo(30), history: [{ from: null, to: 'Sent', at: daysAgo(30) }] },
  ];
  assert.equal(northStar(apps), 50);
});

test('daysBetween never returns negative numbers', () => {
  assert.equal(daysBetween(daysAgo(-5), now), 0);
});
