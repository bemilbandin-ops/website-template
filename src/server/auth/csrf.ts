import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

import type { AstroCookies } from 'astro';

import { getSessionCookieOptions, getSessionSecret } from './sessions.ts';

export const CSRF_COOKIE_NAME = 'playrewards_csrf';

const sign = (nonce: string, secret: string) =>
  createHmac('sha256', secret).update(nonce).digest('base64url');

const equal = (left: string, right: string) => {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return (
    leftBuffer.length === rightBuffer.length &&
    timingSafeEqual(leftBuffer, rightBuffer)
  );
};

export const createCsrfToken = (secret = getSessionSecret()) => {
  const nonce = randomBytes(32).toString('base64url');
  return `${nonce}.${sign(nonce, secret)}`;
};

const isSignedToken = (token: string, secret: string) => {
  const [nonce, signature, extra] = token.split('.');
  return Boolean(
    nonce && signature && !extra && equal(signature, sign(nonce, secret)),
  );
};

export const getCsrfToken = (cookies: AstroCookies) => {
  const secret = getSessionSecret();
  const existing = cookies.get(CSRF_COOKIE_NAME)?.value;
  if (existing && isSignedToken(existing, secret)) return existing;

  const token = createCsrfToken(secret);
  cookies.set(CSRF_COOKIE_NAME, token, {
    ...getSessionCookieOptions(),
    sameSite: 'strict',
  });
  return token;
};

export const isValidCsrfRequest = (
  request: Request,
  cookieToken: string | null,
  formData: FormData,
  secret = getSessionSecret(),
) => {
  const source =
    request.headers.get('origin') ?? request.headers.get('referer');
  if (!source) return false;

  try {
    if (new URL(source).origin !== new URL(request.url).origin) return false;
  } catch {
    return false;
  }

  const submittedToken = formData.get('csrfToken');
  return Boolean(
    cookieToken &&
    typeof submittedToken === 'string' &&
    isSignedToken(cookieToken, secret) &&
    equal(cookieToken, submittedToken),
  );
};

export const hasValidCsrf = (
  request: Request,
  cookies: AstroCookies,
  formData: FormData,
) =>
  isValidCsrfRequest(
    request,
    cookies.get(CSRF_COOKIE_NAME)?.value ?? null,
    formData,
  );
