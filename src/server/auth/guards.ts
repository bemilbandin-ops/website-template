import type { AuthUser } from './auth.types.ts';
import { getSessionUser } from './sessions.ts';

export async function requireUser(request: Request): Promise<AuthUser> {
  const user = await getSessionUser(request);
  if (!user || user.isBanned) throw new Error('Authentication required');
  return user;
}

export async function requireAdmin(request: Request): Promise<AuthUser> {
  const user = await requireUser(request);
  if (!user.isAdmin) throw new Error('Administrator access required');
  return user;
}

export async function redirectIfLoggedIn(request: Request) {
  return (await getSessionUser(request))
    ? Response.redirect('/dashboard')
    : null;
}
