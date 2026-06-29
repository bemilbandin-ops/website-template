import assert from 'node:assert/strict';
import test from 'node:test';

import { checkRateLimit, resetRateLimits } from './rateLimit.ts';

test('allows a bounded number of attempts per key and window', () => {
  resetRateLimits();
  assert.equal(checkRateLimit('login:1', 2, 60_000), true);
  assert.equal(checkRateLimit('login:1', 2, 60_000), true);
  assert.equal(checkRateLimit('login:1', 2, 60_000), false);
  assert.equal(checkRateLimit('login:2', 2, 60_000), true);
});
