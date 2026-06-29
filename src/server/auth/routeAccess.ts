const protectedPaths = [
  '/dashboard',
  '/cashout',
  '/account/settings',
  '/admin',
  '/api/payouts',
  '/api/admin',
];

export const isProtectedPath = (pathname: string) =>
  protectedPaths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
