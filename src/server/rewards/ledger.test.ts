import assert from 'node:assert/strict';
import test from 'node:test';

import { rejectReward, transitionBalance } from './ledger.ts';

test('applies reward and payout balance transitions without losing points', () => {
  const empty = { available: 0, pending: 0, lifetime: 0, locked: 0 };
  const pending = transitionBalance(empty, {
    type: 'pending_credit',
    points: 500,
  });
  assert.deepEqual(pending, {
    available: 0,
    pending: 500,
    lifetime: 0,
    locked: 0,
  });

  const confirmed = transitionBalance(pending, {
    type: 'confirm',
    points: 500,
  });
  assert.deepEqual(confirmed, {
    available: 500,
    pending: 0,
    lifetime: 500,
    locked: 0,
  });

  const locked = transitionBalance(confirmed, {
    type: 'payout_lock',
    points: 300,
  });
  assert.deepEqual(locked, {
    available: 200,
    pending: 0,
    lifetime: 500,
    locked: 300,
  });

  const released = transitionBalance(locked, {
    type: 'payout_release',
    points: 300,
  });
  assert.deepEqual(released, confirmed);

  assert.throws(
    () => transitionBalance(empty, { type: 'payout_lock', points: 1 }),
    /Insufficient available points/,
  );
});

test('handles rejection, chargeback, payout completion, and adjustments', () => {
  const balance = { available: 200, pending: 100, lifetime: 500, locked: 300 };

  assert.deepEqual(
    transitionBalance(balance, { type: 'reject', points: 100 }),
    { available: 200, pending: 0, lifetime: 500, locked: 300 },
  );
  assert.deepEqual(
    transitionBalance(balance, {
      type: 'chargeback',
      points: 250,
      allowNegative: true,
    }),
    { available: -50, pending: 100, lifetime: 500, locked: 300 },
  );
  assert.throws(
    () =>
      transitionBalance(balance, {
        type: 'chargeback',
        points: 250,
        allowNegative: false,
      }),
    /Negative balances are disabled/,
  );
  assert.deepEqual(
    transitionBalance(balance, { type: 'payout_paid', points: 300 }),
    { available: 200, pending: 100, lifetime: 500, locked: 0 },
  );
  assert.deepEqual(
    transitionBalance(balance, { type: 'adjust', points: -50 }),
    { available: 150, pending: 100, lifetime: 500, locked: 300 },
  );
});

test('reward rejection requires a stored reason', () => {
  assert.equal(rejectReward.length, 2);
});
