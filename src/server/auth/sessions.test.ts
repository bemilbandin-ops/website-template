import assert from 'node:assert/strict';
import test from 'node:test';

import { hashSessionToken } from './sessions.ts';

test('session token hashes are deterministic and never store the raw token', () => {
  const token = 'plain-session-token';
  const hash = hashSessionToken(token, 'secret-one');

  assert.equal(hash, hashSessionToken(token, 'secret-one'));
  assert.notEqual(hash, hashSessionToken(token, 'secret-two'));
  assert.notEqual(hash, token);
  assert.match(hash, /^[a-f0-9]{64}$/);
});
