import type { APIRoute } from 'astro';

import { hasValidCsrf } from '../../../server/auth/csrf';
import {
  destroySession,
  SESSION_COOKIE_NAME,
} from '../../../server/auth/sessions';

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  if (!hasValidCsrf(request, cookies, await request.formData())) {
    return new Response('Invalid CSRF token', { status: 403 });
  }
  await destroySession(request);
  cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
  return redirect('/');
};
