import { randomUUID } from 'node:crypto';

import type { APIRoute } from 'astro';

import { requireAdmin } from '../../../../server/auth/guards';
import { checkRateLimit } from '../../../../server/fraud/rateLimit';
import { adminAdjustBalance } from '../../../../server/rewards/ledger';
import { adminAdjustmentSchema } from '../../../../server/validation/adminSchemas';

export const POST: APIRoute = async ({ request, redirect }) => {
  const admin = await requireAdmin(request).catch(() => null);
  if (!admin)
    return new Response('Administrator access required', { status: 403 });
  if (!checkRateLimit(`admin:${admin.id}`, 30, 60_000)) {
    return new Response('Too many admin actions', { status: 429 });
  }
  const parsed = adminAdjustmentSchema.safeParse(
    Object.fromEntries(await request.formData()),
  );
  if (!parsed.success)
    return new Response('Invalid balance adjustment', { status: 400 });
  await adminAdjustBalance({
    ...parsed.data,
    adminUserId: admin.id,
    adjustmentId: randomUUID(),
  });
  return redirect(`/admin/users/${parsed.data.userId}`);
};
