import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import classify from '../api/classify.js';
import draft from '../api/draft.js';
import health from '../api/health.js';

function mockRes() {
  const res = { statusCode: 200, body: null };
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (b) => { res.body = b; return res; };
  return res;
}
const req = (body, method = 'POST') => ({ method, body, headers: { 'x-forwarded-for': `1.2.3.${Math.random()}` } });
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; delete process.env.ANTHROPIC_API_KEY; });

test('health reports AI off without a key', () => {
  const res = mockRes();
  health(req({}, 'GET'), res);
  assert.equal(res.body.ai, false);
});

test('classify returns 501 without a key so the browser falls back', async () => {
  const res = mockRes();
  await classify(req({ text: 'hello' }), res);
  assert.equal(res.statusCode, 501);
});

test('classify validates the model output against allowed statuses', async () => {
  process.env.ANTHROPIC_API_KEY = 'test';
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ content: [{ type: 'text', text: '{"company":"Acme","role":"PM","status":"Hired!!","confidence":0.99}' }] }),
  });
  const res = mockRes();
  await classify(req({ text: 'From: a@acme.example\nWe would love to chat.' }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.status, null);
  assert.ok(res.body.confidence <= 0.5);
});

test('classify passes through a valid status', async () => {
  process.env.ANTHROPIC_API_KEY = 'test';
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ content: [{ type: 'text', text: 'Here you go: {"company":"Acme","role":"PM","status":"Rejected","confidence":0.93,"summary":"Rejection."}' }] }),
  });
  const res = mockRes();
  await classify(req({ text: 'Unfortunately we are moving forward with other candidates.' }), res);
  assert.equal(res.body.status, 'Rejected');
  assert.equal(res.body.company, 'Acme');
});

test('draft requires company and role', async () => {
  process.env.ANTHROPIC_API_KEY = 'test';
  const res = mockRes();
  await draft(req({ company: '' }), res);
  assert.equal(res.statusCode, 400);
});
