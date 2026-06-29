import assert from 'node:assert/strict';
import test from 'node:test';

import { isProtectedPath } from './routeAccess.ts';

test('classifies protected application routes without matching public lookalikes', () => {
  for (const path of [
    '/dashboard',
    '/cashout',
    '/account/settings',
    '/admin',
    '/admin/users/123',
    '/api/payouts/request',
    '/api/admin/payouts/update',
  ]) {
    assert.equal(isProtectedPath(path), true, path);
  }

  for (const path of ['/account/login', '/earn', '/administrator']) {
    assert.equal(isProtectedPath(path), false, path);
  }
});
