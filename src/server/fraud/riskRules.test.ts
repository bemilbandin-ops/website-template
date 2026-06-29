import assert from 'node:assert/strict';
import test from 'node:test';

import { assessPayoutRisk } from './riskRules.ts';

test('blocks negative balances and flags suspicious new payout accounts', () => {
  assert.deepEqual(
    assessPayoutRisk({
      minutesSinceSignup: 5,
      launchCount: 0,
      failedCallbacks: 4,
      availablePoints: 100,
    }),
    {
      block: false,
      manualReview: true,
      reasons: ['new_account', 'no_offerwall_launches', 'failed_callbacks'],
    },
  );
  assert.equal(
    assessPayoutRisk({
      minutesSinceSignup: 60,
      launchCount: 1,
      failedCallbacks: 0,
      availablePoints: -1,
    }).block,
    true,
  );
});
