import assert from 'node:assert/strict';
import test from 'node:test';

import { createCsrfToken, isValidCsrfRequest } from './csrf.ts';

const secret = 'test-session-secret';

test('accepts a signed CSRF token from the same origin', () => {
  const token = createCsrfToken(secret);
  const formData = new FormData();
  formData.set('csrfToken', token);

  assert.equal(
    isValidCsrfRequest(
      new Request('https://play.test/api/payouts/request', {
        method: 'POST',
        headers: { origin: 'https://play.test' },
      }),
      token,
      formData,
      secret,
    ),
    true,
  );
});

test('rejects missing, forged, and cross-origin CSRF submissions', () => {
  const token = createCsrfToken(secret);
  const formData = new FormData();
  formData.set('csrfToken', token);
  const sameOrigin = new Request('https://play.test/api/payouts/request', {
    method: 'POST',
    headers: { referer: 'https://play.test/cashout' },
  });

  assert.equal(isValidCsrfRequest(sameOrigin, null, formData, secret), false);
  assert.equal(
    isValidCsrfRequest(sameOrigin, `${token}x`, formData, secret),
    false,
  );
  assert.equal(
    isValidCsrfRequest(
      new Request('https://play.test/api/payouts/request', {
        method: 'POST',
        headers: { origin: 'https://evil.test' },
      }),
      token,
      formData,
      secret,
    ),
    false,
  );
});
