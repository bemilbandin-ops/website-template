import type { APIRoute } from 'astro';

import { hashPassword } from '../../../server/auth/passwords';
import {
  createSession,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from '../../../server/auth/sessions';
import { createUser, findUserByEmail } from '../../../server/auth/users';
import { registerSchema } from '../../../server/validation/authSchemas';
import { checkRateLimit } from '../../../server/fraud/rateLimit';

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
  if (!checkRateLimit(`register:${ip}`, 5, 60 * 60_000)) {
    return new Response('Too many registration attempts', { status: 429 });
  }
  const formData = Object.fromEntries(await request.formData());
  const parsed = registerSchema.safeParse(formData);
  if (!parsed.success) return redirect('/account/register?error=invalid');

  if (await findUserByEmail(parsed.data.email)) {
    return redirect('/account/register?error=duplicate');
  }

  try {
    const user = await createUser({
      email: parsed.data.email,
      passwordHash: await hashPassword(parsed.data.password),
      username: parsed.data.username || undefined,
    });
    const token = await createSession(user.id, request);
    cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return redirect('/dashboard');
  } catch {
    return redirect('/account/register?error=duplicate');
  }
};
