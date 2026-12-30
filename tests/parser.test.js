import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEmail, detectDistress } from '../src/lib/parser.js';

test('rejection email', () => {
  const r = parseEmail(`From: Talent Team <careers@northwindlabs.example>
Subject: Your application to Northwind Labs
Hi Alex, thank you for your interest in the Associate Product Manager role. Unfortunately, we have decided to move forward with other candidates.`);
  assert.equal(r.status, 'Rejected');
  assert.equal(r.company, 'Northwind Labs');
  assert.equal(r.role, 'Associate Product Manager');
  assert.ok(r.confidence >= 0.8);
});

test('interview invitation email', () => {
  const r = parseEmail(`From: Priya Shah <priya.shah@lumenanalytics.example>
Subject: Next steps - Product Analyst
Hi Alex, we'd like to invite you to an interview for the Product Analyst position at Lumen Analytics. Please share your availability.`);
  assert.equal(r.status, 'Interview Invitation');
  assert.equal(r.senderName, 'Priya Shah');
  assert.equal(r.senderEmail, 'priya.shah@lumenanalytics.example');
  assert.equal(r.company, 'Lumen Analytics');
  assert.equal(r.role, 'Product Analyst');
});

test('application received email falls back to the sender domain for company', () => {
  const r = parseEmail(`From: no-reply@kestrelai.example
Subject: Application received
Thank you for applying! We have received your application for the Business Systems Analyst role.`);
  assert.equal(r.status, 'Sent');
  assert.equal(r.company, 'Kestrelai');
  assert.equal(r.role, 'Business Systems Analyst');
});

test('ambiguous email has low confidence', () => {
  const r = parseEmail('From: someone@gmail.com\nHey, quick question about next week.');
  assert.equal(r.status, null);
  assert.ok(r.confidence < 0.8);
});

test('distress detection', () => {
  assert.equal(detectDistress('I feel hopeless about this search'), true);
  assert.equal(detectDistress('How do I prep for a panel interview?'), false);
});
