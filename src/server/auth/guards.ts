import type { AuthUser } from './auth.types.ts';
import { getSessionUser } from './sessions.ts';

export const getApiAuthError = (user: AuthUser | null, adminOnly = false) => {
  if (!user) return new Response('Unauthorized', { status: 401 });
  if (user.isBanned || (adminOnly && !user.isAdmin)) {
    return new Response('Forbidden', { status: 403 });
  }
  return null;
};

const requireApiAccess = async (request: Request, adminOnly: boolean) => {
  const user = await getSessionUser(request);
  return getApiAuthError(user, adminOnly) ?? user!;
};

export const requireApiUser = (request: Request) =>
  requireApiAccess(request, false);

export const requireApiAdmin = (request: Request) =>
  requireApiAccess(request, true);
