import test from 'node:test';
import assert from 'node:assert/strict';
import { guardRedirect, portalFor, ROLE_HOME } from '../src/lib/roles.js';
import articles from '../src/data/articles.json' with { type: 'json' };

const u = (role, onboarded = true) => ({ role, onboarded });

test('each portal belongs to one role', () => {
  assert.equal(portalFor('/app/learn/x'), 'seeker');
  assert.equal(portalFor('/admin?tab=metrics'), 'admin');
  assert.equal(portalFor('/admin-login'), null);
  assert.equal(portalFor('/login'), null);
  assert.equal(portalFor('/login/mentor'), null);
});

test('a job seeker cannot open admin, mentor or recruiter pages', () => {
  for (const p of ['/admin', '/admin/settings', '/mentor/dashboard', '/recruiter/jobs']) assert.equal(guardRedirect(p, u('seeker')), ROLE_HOME.seeker);
  assert.equal(guardRedirect('/app/learn', u('seeker')), null);
});

test('an admin cannot open job-seeker pages', () => {
  for (const p of ['/app/dashboard', '/app/learn', '/mentor/dashboard', '/recruiter/dashboard']) assert.equal(guardRedirect(p, u('admin')), '/admin');
  assert.equal(guardRedirect('/admin', u('admin')), null);
});

test('signed-out visitors go to the right login page', () => {
  assert.equal(guardRedirect('/admin', null), '/admin-login');
  assert.equal(guardRedirect('/app/dashboard', null), '/login/seeker');
  assert.equal(guardRedirect('/mentor/profile', null), '/login/mentor');
  assert.equal(guardRedirect('/recruiter/jobs', null), '/login/recruiter');
  assert.equal(guardRedirect('/', null), null);
});

test('only job seekers onboard', () => {
  assert.equal(guardRedirect('/app/dashboard', u('seeker', false)), '/onboarding');
  assert.equal(guardRedirect('/onboarding', u('recruiter')), ROLE_HOME.recruiter);
});

import { readMinutes } from '../src/lib/readtime.js';

test('read times come from the word count', () => {
  const bySlug = Object.fromEntries(articles.map((a) => [a.slug, readMinutes(a.body)]));
  assert.equal(bySlug['break-into-product-management'], 20);
  assert.equal(bySlug['leverage-ai-job-search'], 10);
  assert.ok(articles.every((a) => readMinutes(a.body) >= 1));
});

test('knowledge base articles are well formed and unique', () => {
  const slugs = new Set(articles.map((a) => a.slug));
  assert.equal(slugs.size, articles.length);
  for (const a of articles) {
    assert.ok(a.title && a.category && a.summary && a.body.length > 300, a.slug);
    assert.ok(!('minutes' in a), 'read time is calculated, not stored');
    assert.match(a.slug, /^[a-z0-9-]+$/);
  }
});
