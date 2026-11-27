import test from 'node:test';
import assert from 'node:assert/strict';
import { createLimiter, defaultNlpTimeoutMs, overFailureCap } from '../server/rateLimit.js';

test('limiter blocks after max hits and recovers after the window', () => {
  let t = 0;
  const l = createLimiter(2, 1000, () => t);
  assert.ok(l.take('a').ok);
  assert.ok(l.take('a').ok);
  const blocked = l.take('a');
  assert.equal(blocked.ok, false);
  assert.equal(blocked.retryAfterSeconds, 1);
  assert.ok(l.take('b').ok); // keys are independent
  t = 1001;
  assert.ok(l.take('a').ok);
});

test('record-then-count lets only max parallel attempts through', () => {
  const MAX = 5;
  let rows = 0;
  const allowed = Array.from({ length: 1000 }, () => { rows += 1; return !overFailureCap(rows, MAX); }).filter(Boolean);
  assert.equal(allowed.length, MAX);
});

test('NLP timeout defaults', () => {
  assert.equal(defaultNlpTimeoutMs('http://127.0.0.1:8000'), 5000);
  assert.equal(defaultNlpTimeoutMs('http://localhost:8000'), 5000);
  assert.equal(defaultNlpTimeoutMs('https://x.onrender.com'), 45000);
  assert.equal(defaultNlpTimeoutMs('https://x.onrender.com', '9000'), 9000);
});
