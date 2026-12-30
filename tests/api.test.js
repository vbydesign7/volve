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

import videoRoom, { roomName } from '../api/video-room.js';

test('video-room returns 501 without a key so the browser uses Jitsi', async () => {
  const res = mockRes();
  await videoRoom(req({ roomId: 'gs-s1' }), res);
  assert.equal(res.statusCode, 501);
  assert.equal(res.body.fallback, 'jitsi');
});

test('video-room rejects bad room ids and creates Daily rooms with an expiry', async () => {
  process.env.DAILY_API_KEY = 'k';
  let res = mockRes();
  await videoRoom(req({ roomId: '../../etc' }), res);
  assert.equal(res.statusCode, 400);
  const calls = [];
  globalThis.fetch = async (url, opts = {}) => {
    calls.push({ url, opts });
    if (!opts.method) return { ok: false, status: 404 };
    return { ok: true, json: async () => ({ url: 'https://volve.daily.co/' + JSON.parse(opts.body).name }) };
  };
  res = mockRes();
  await videoRoom(req({ roomId: 'mr-abc~s1', minutes: 30 }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.provider, 'daily');
  const body = JSON.parse(calls[1].opts.body);
  assert.equal(body.name, roomName('mr-abc~s1', 'k'));
  assert.ok(body.properties.exp > Date.now() / 1000);
  delete process.env.DAILY_API_KEY;
});
