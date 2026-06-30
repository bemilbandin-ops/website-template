import type { APIRoute } from 'astro';

import { hasValidCsrf } from '../../../../server/auth/csrf';
import { requireApiAdmin } from '../../../../server/auth/guards';
import { checkRateLimit } from '../../../../server/fraud/rateLimit';
import {
  approvePayout,
  markPayoutPaid,
  rejectPayout,
} from '../../../../server/payouts/payoutService';
import { reportServerError } from '../../../../server/reportError';
import { payoutUpdateSchema } from '../../../../server/validation/payoutSchemas';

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
  const parsed = payoutUpdateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success)
    return new Response('Invalid payout update', { status: 400 });
  const { payoutId, action, note } = parsed.data;

  try {
    if (action === 'approve') await approvePayout(payoutId, admin.id);
    if (action === 'paid') await markPayoutPaid(payoutId, admin.id);
    if (action === 'reject') {
      if (!note || note.length < 10)
        return new Response('Rejection note must be at least 10 characters', {
          status: 400,
        });
      await rejectPayout(payoutId, admin.id, note);
    }
    return redirect('/admin/payouts');
  } catch (error) {
    reportServerError('admin-payout-update', error);
    return new Response('Payout update conflict', { status: 409 });
  }
};
