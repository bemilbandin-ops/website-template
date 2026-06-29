import type { APIRoute } from 'astro';

import { verifyPassword } from '../../../server/auth/passwords';
import {
  createSession,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from '../../../server/auth/sessions';
import { findUserByEmail, recordLogin } from '../../../server/auth/users';
import { loginSchema } from '../../../server/validation/authSchemas';
import { checkRateLimit } from '../../../server/fraud/rateLimit';

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
  if (!checkRateLimit(`login:${ip}`, 10, 15 * 60_000)) {
    return new Response('Too many login attempts', { status: 429 });
  }
  const formData = Object.fromEntries(await request.formData());
  const parsed = loginSchema.safeParse(formData);
  const next =
    typeof formData.next === 'string' &&
    formData.next.startsWith('/') &&
    !formData.next.startsWith('//')
      ? formData.next
      : '/dashboard';

  if (!parsed.success) return redirect('/account/login?error=invalid');

  const user = await findUserByEmail(parsed.data.email);
  if (
    !user ||
    user.isBanned ||
    !(await verifyPassword(parsed.data.password, user.passwordHash))
  ) {
    return redirect('/account/login?error=invalid');
  }

  const token = await createSession(user.id, request);
  cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
  await recordLogin(user.id);
  return redirect(next);
};
