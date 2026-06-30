import assert from 'node:assert/strict';
import test from 'node:test';

import {
  getPayoutRequestErrorCode,
  validatePayoutAmount,
} from './payoutService.ts';

test('enforces the minimum cashout and available balance', () => {
  assert.equal(validatePayoutAmount(5000, 5000, 5000), null);
  assert.equal(
    validatePayoutAmount(4999, 5000, 5000),
    'Minimum cashout is 5,000 points',
  );
  assert.equal(
    validatePayoutAmount(6000, 5000, 5000),
    'Insufficient available points',
  );
  assert.equal(
    validatePayoutAmount(5000.5, 6000, 5000),
    'Amount must be a whole number of points',
  );
});

test('maps payout failures to stable external error codes', () => {
  assert.equal(
    getPayoutRequestErrorCode(new Error('Insufficient available points')),
    'insufficient_points',
  );
  assert.equal(
    getPayoutRequestErrorCode(
      new Error('Payout blocked pending account review'),
    ),
    'account_review',
  );
  assert.equal(
    getPayoutRequestErrorCode(new Error('private database detail')),
    'request_failed',
  );
});
