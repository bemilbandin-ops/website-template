import type { APIRoute } from 'astro';

import { setUserBanned } from '../../../../server/admin/adminService';
import { hasValidCsrf } from '../../../../server/auth/csrf';
import { requireApiAdmin } from '../../../../server/auth/guards';
import { checkRateLimit } from '../../../../server/fraud/rateLimit';
import { userBanSchema } from '../../../../server/validation/adminSchemas';

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const admin = await requireApiAdmin(request);
  if (admin instanceof Response) return admin;
  const formData = await request.formData();
  if (!hasValidCsrf(request, cookies, formData)) {
    return new Response('Invalid CSRF token', { status: 403 });
  }
  if (!(await checkRateLimit(`admin:${admin.id}`, 30, 60_000))) {
    return new Response('Too many admin actions', { status: 429 });
  }
  const parsed = userBanSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success)
    return new Response('Invalid user update', { status: 400 });
  await setUserBanned({
    adminUserId: admin.id,
    userId: parsed.data.userId,
    banned: parsed.data.action === 'ban',
    note: parsed.data.note,
  });
  return redirect(`/admin/users/${parsed.data.userId}`);
};
