import type { APIRoute } from 'astro';

import { setUserBanned } from '../../../../server/admin/adminService';
import { requireAdmin } from '../../../../server/auth/guards';
import { checkRateLimit } from '../../../../server/fraud/rateLimit';
import { userBanSchema } from '../../../../server/validation/adminSchemas';

export const POST: APIRoute = async ({ request, redirect }) => {
  const admin = await requireAdmin(request).catch(() => null);
  if (!admin)
    return new Response('Administrator access required', { status: 403 });
  if (!checkRateLimit(`admin:${admin.id}`, 30, 60_000)) {
    return new Response('Too many admin actions', { status: 429 });
  }
  const parsed = userBanSchema.safeParse(
    Object.fromEntries(await request.formData()),
  );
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
