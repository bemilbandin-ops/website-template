import type { APIRoute } from 'astro';

import { requestPayout } from '../../../server/payouts/payoutService';
import { payoutRequestSchema } from '../../../server/validation/payoutSchemas';
import { checkRateLimit } from '../../../server/fraud/rateLimit';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  if (!checkRateLimit(`payout:${locals.user!.id}`, 5, 60 * 60_000)) {
    return new Response('Too many payout requests', { status: 429 });
  }
  const parsed = payoutRequestSchema.safeParse(
    Object.fromEntries(await request.formData()),
  );
  if (!parsed.success) return redirect('/cashout?error=Invalid+payout+details');

  try {
    await requestPayout({
      userId: locals.user!.id,
      ...parsed.data,
      requestedIp: request.headers
        .get('x-forwarded-for')
        ?.split(',')[0]
        ?.trim(),
    });
    return redirect('/cashout?requested=1');
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Payout request failed';
    return redirect(`/cashout?error=${encodeURIComponent(message)}`);
  }
};
