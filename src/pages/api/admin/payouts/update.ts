import type { APIRoute } from 'astro';

import { requireAdmin } from '../../../../server/auth/guards';
import { checkRateLimit } from '../../../../server/fraud/rateLimit';
import {
  approvePayout,
  markPayoutPaid,
  rejectPayout,
} from '../../../../server/payouts/payoutService';
import { payoutUpdateSchema } from '../../../../server/validation/payoutSchemas';

export const POST: APIRoute = async ({ request, redirect }) => {
  const admin = await requireAdmin(request).catch(() => null);
  if (!admin)
    return new Response('Administrator access required', { status: 403 });
  if (!checkRateLimit(`admin:${admin.id}`, 30, 60_000)) {
    return new Response('Too many admin actions', { status: 429 });
  }
  const parsed = payoutUpdateSchema.safeParse(
    Object.fromEntries(await request.formData()),
  );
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
    return new Response(
      error instanceof Error ? error.message : 'Payout update failed',
      { status: 409 },
    );
  }
};
