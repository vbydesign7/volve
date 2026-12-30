import test from 'node:test';
import assert from 'node:assert/strict';
import { workTypeOf, matchRate, responseChance, splitTracker, applicationForJob } from '../src/lib/matching.js';

const user = { targetRole: 'Associate Product Manager', industry: 'SaaS', location: 'Orlando, FL' };
const job = (o) => ({ id: 'j', title: 'Product Analyst', company: 'Acme', location: 'Remote (US)', remote: true, postedHoursAgo: 5, tags: [], ...o });

test('work type comes from the location unless set', () => {
  assert.equal(workTypeOf({ location: 'Remote (US)' }), 'Remote');
  assert.equal(workTypeOf({ location: 'Tampa, FL (hybrid)' }), 'Hybrid');
  assert.equal(workTypeOf({ location: 'Jacksonville, FL', remote: false }), 'In office');
  assert.equal(workTypeOf({ location: 'Remote (US)', workType: 'Hybrid' }), 'Hybrid');
  assert.equal(workTypeOf({}), '');
});

test('match rate rewards title fit, location and freshness', () => {
  const best = matchRate(job({ title: 'Associate Product Manager', tags: ['SaaS'] }), user);
  assert.equal(best.score, 100);
  assert.ok(best.reasons.includes('Title matches your target role'));
  const weak = matchRate(job({ title: 'Warehouse Lead', location: 'Atlanta, GA', remote: false, postedHoursAgo: 300 }), user);
  assert.equal(weak.score, 0);
  const local = matchRate(job({ title: 'Warehouse Lead', location: 'Orlando, FL', remote: false, postedHoursAgo: 300 }), user);
  assert.equal(local.score, 15);
});

test('chance of hearing back is a plain label', () => {
  assert.equal(responseChance(job({ title: 'Associate Product Manager', tags: ['SaaS'] }), user), 'High');
  assert.equal(responseChance(job({ title: 'Warehouse Lead', location: 'Atlanta, GA', remote: false, postedHoursAgo: 300 }), user), 'Low');
});

test('applying moves a job from Open jobs to Applied to', () => {
  const jobs = [job({ id: 'j1', title: 'Associate Product Manager' }), job({ id: 'j2', title: 'Product Analyst', company: 'Beta' })];
  let apps = [];
  let s = splitTracker(jobs, apps, user);
  assert.equal(s.open.length, 2);
  assert.equal(s.applied.length, 0);
  assert.equal(s.open[0].id, 'j1', 'best match first');

  apps = [{ id: 'a1', jobId: 'j1', company: 'Acme', role: 'Associate Product Manager', status: 'Sent', appliedAt: new Date().toISOString() }];
  s = splitTracker(jobs, apps, user);
  assert.deepEqual(s.open.map((j) => j.id), ['j2']);
  assert.deepEqual(s.applied.map((a) => a.id), ['a1']);
});

test('saved jobs stay open; matching works without a jobId', () => {
  const jobs = [job({ id: 'j2', company: 'Beta Inc.' })];
  const apps = [{ id: 'a2', company: 'Beta', role: 'product analyst', status: 'Saved' }];
  assert.equal(applicationForJob(jobs[0], apps)?.id, 'a2');
  const s = splitTracker(jobs, apps, user);
  assert.equal(s.open[0].saved, true);
  assert.equal(s.applied.length, 0);
});
