import { randomUUID } from 'node:crypto';

import type { APIRoute } from 'astro';

import { hasValidCsrf } from '../../../../server/auth/csrf';
import { requireApiAdmin } from '../../../../server/auth/guards';
import { checkRateLimit } from '../../../../server/fraud/rateLimit';
import { adminAdjustBalance } from '../../../../server/rewards/ledger';
import { adminAdjustmentSchema } from '../../../../server/validation/adminSchemas';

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
  const parsed = adminAdjustmentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success)
    return new Response('Invalid balance adjustment', { status: 400 });
  await adminAdjustBalance({
    ...parsed.data,
    adminUserId: admin.id,
    adjustmentId: randomUUID(),
  });
  return redirect(`/admin/users/${parsed.data.userId}`);
};
