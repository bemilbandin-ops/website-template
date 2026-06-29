import assert from 'node:assert/strict';
import test from 'node:test';

import { hashPassword, verifyPassword } from './passwords.ts';

test('hashes a password and verifies only the matching value', async () => {
  const hash = await hashPassword('correct horse battery staple');

  assert.notEqual(hash, 'correct horse battery staple');
  assert.equal(
    await verifyPassword('correct horse battery staple', hash),
    true,
  );
  assert.equal(await verifyPassword('wrong password', hash), false);
});
