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
      isEmailVerified: true,
      kycStatus: 'not_required',
      payoutDestination: 'payout@example.test',
      verifiedPayoutDestination: 'payout@example.test',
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
      isEmailVerified: true,
      kycStatus: 'not_required',
      payoutDestination: 'payout@example.test',
      verifiedPayoutDestination: 'payout@example.test',
    }).block,
    true,
  );
});

test('blocks unverified identity and reviews payout destination changes', () => {
  const base = {
    minutesSinceSignup: 60,
    launchCount: 1,
    failedCallbacks: 0,
    availablePoints: 10_000,
    kycStatus: 'not_required',
    payoutDestination: 'new@example.test',
    verifiedPayoutDestination: 'old@example.test',
  };

  assert.equal(
    assessPayoutRisk({ ...base, isEmailVerified: false }).block,
    true,
  );
  assert.deepEqual(
    assessPayoutRisk({ ...base, isEmailVerified: true }).reasons,
    ['unverified_payout_destination'],
  );
  assert.equal(
    assessPayoutRisk({
      ...base,
      isEmailVerified: true,
      kycStatus: 'rejected',
    }).block,
    true,
  );
});
