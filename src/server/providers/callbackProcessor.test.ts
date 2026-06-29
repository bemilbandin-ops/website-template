import assert from 'node:assert/strict';
import test from 'node:test';

import { decideCallbackAction } from './callbackProcessor.ts';

test('maps callback retries and state changes to one ledger action', () => {
  assert.equal(decideCallbackAction(null, 'pending'), 'credit_pending');
  assert.equal(decideCallbackAction(null, 'confirmed'), 'credit_confirmed');
  assert.equal(decideCallbackAction('pending', 'confirmed'), 'confirm');
  assert.equal(decideCallbackAction('pending', 'rejected'), 'reject');
  assert.equal(decideCallbackAction('confirmed', 'chargeback'), 'chargeback');
  assert.equal(decideCallbackAction('confirmed', 'confirmed'), 'duplicate');
});
