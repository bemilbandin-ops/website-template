import { createHmac } from 'node:crypto';

import { and, eq, gt } from 'drizzle-orm';
import { nanoid } from 'nanoid';

import { getDb } from '../db/client.ts';
import { sessions, users } from '../db/schema.ts';
import type { AuthUser } from './auth.types.ts';

export const SESSION_COOKIE_NAME = 'playrewards_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export const getSessionSecret = () => {
  const secret = import.meta.env?.SESSION_SECRET ?? process.env.SESSION_SECRET;
  if (!secret) throw new Error('SESSION_SECRET is required');
  return secret;
};

export const hashSessionToken = (token: string, secret = getSessionSecret()) =>
  createHmac('sha256', secret).update(token).digest('hex');

const readSessionToken = (request: Request) => {
  const cookie = request.headers.get('cookie');
  if (!cookie) return null;

  for (const part of cookie.split(';')) {
    const [name, ...value] = part.trim().split('=');
    if (name === SESSION_COOKIE_NAME)
      return decodeURIComponent(value.join('='));
  }

  return null;
};

export async function createSession(userId: string, request: Request) {
  const token = nanoid(64);
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);

  await getDb()
    .insert(sessions)
    .values({
      userId,
      sessionTokenHash: hashSessionToken(token),
      expiresAt,
      ipAddress: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim(),
      userAgent: request.headers.get('user-agent'),
    });

  return token;
}

export async function getSessionUser(
  request: Request,
): Promise<AuthUser | null> {
  const token = readSessionToken(request);
  if (!token) return null;

  const [user] = await getDb()
    .select({
      id: users.id,
      email: users.email,
      username: users.username,
      displayName: users.displayName,
      country: users.country,
      payoutEmail: users.payoutEmail,
      isAdmin: users.isAdmin,
      isBanned: users.isBanned,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(
      and(
        eq(sessions.sessionTokenHash, hashSessionToken(token)),
        gt(sessions.expiresAt, new Date()),
      ),
    )
    .limit(1);

  return user ?? null;
}

export async function destroySession(request: Request) {
  const token = readSessionToken(request);
  if (!token) return;

  await getDb()
    .delete(sessions)
    .where(eq(sessions.sessionTokenHash, hashSessionToken(token)));
}

export const getSessionCookieOptions = () => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: import.meta.env?.PROD ?? process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: SESSION_MAX_AGE_SECONDS,
});
