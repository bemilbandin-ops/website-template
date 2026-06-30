import { defineMiddleware } from 'astro:middleware';

import { getApiAuthError } from './server/auth/guards';
import { getSessionUser } from './server/auth/sessions';
import { isProtectedPath } from './server/auth/routeAccess';

export const onRequest = defineMiddleware(async (context, next) => {
  const { request, url, redirect } = context;
  const needsSession =
    isProtectedPath(url.pathname) ||
    url.pathname.startsWith('/account/') ||
    url.pathname === '/earn' ||
    url.pathname === '/surveys';

  if (!needsSession) {
    context.locals.user = null;
    return next();
  }

  const user = await getSessionUser(request);
  context.locals.user = user;

  if (url.pathname.startsWith('/api/')) {
    const error = getApiAuthError(user, url.pathname.startsWith('/api/admin'));
    if (error) return error;
  }

  if (isProtectedPath(url.pathname) && !user) {
    const nextPath = encodeURIComponent(`${url.pathname}${url.search}`);
    return redirect(`/account/login?next=${nextPath}`);
  }

  if (user?.isBanned && needsSession) {
    return new Response('Account access is restricted.', { status: 403 });
  }

  if (url.pathname.startsWith('/admin') && !user?.isAdmin) {
    return redirect('/dashboard');
  }

  return next();
});
