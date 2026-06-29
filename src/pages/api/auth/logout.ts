import type { APIRoute } from 'astro';

import {
  destroySession,
  SESSION_COOKIE_NAME,
} from '../../../server/auth/sessions';

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  await destroySession(request);
  cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
  return redirect('/');
};
