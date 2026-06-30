import assert from 'node:assert/strict';
import test from 'node:test';

import { getApiAuthError } from './guards.ts';
import type { AuthUser } from './auth.types.ts';

const user: AuthUser = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'user@example.test',
  username: null,
  displayName: null,
  country: null,
  payoutEmail: null,
  isAdmin: false,
  isBanned: false,
};

test('API auth distinguishes unauthenticated and forbidden requests', () => {
  assert.equal(getApiAuthError(null)?.status, 401);
  assert.equal(getApiAuthError({ ...user, isBanned: true })?.status, 403);
  assert.equal(getApiAuthError(user, true)?.status, 403);
  assert.equal(getApiAuthError({ ...user, isAdmin: true }, true), null);
});
