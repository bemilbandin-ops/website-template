import type { APIRoute } from 'astro';

import { hasValidCsrf } from '../../../server/auth/csrf';
import { requireApiUser } from '../../../server/auth/guards';
import {
  getPayoutRequestErrorCode,
  requestPayout,
} from '../../../server/payouts/payoutService';
import { reportServerError } from '../../../server/reportError';
import { payoutRequestSchema } from '../../../server/validation/payoutSchemas';
import { checkRateLimit } from '../../../server/fraud/rateLimit';

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const user = await requireApiUser(request);
  if (user instanceof Response) return user;
  const formData = await request.formData();
  if (!hasValidCsrf(request, cookies, formData)) {
    return new Response('Invalid CSRF token', { status: 403 });
  }
  if (!(await checkRateLimit(`payout:${user.id}`, 5, 60 * 60_000))) {
    return new Response('Too many payout requests', { status: 429 });
  }
  const parsed = payoutRequestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return redirect('/cashout?error=invalid_details');

  try {
    await requestPayout({
      userId: user.id,
      ...parsed.data,
      requestedIp: request.headers
        .get('x-forwarded-for')
        ?.split(',')[0]
        ?.trim(),
    });
    return redirect('/cashout?requested=1');
  } catch (error) {
    reportServerError('payout-request', error);
    return redirect(`/cashout?error=${getPayoutRequestErrorCode(error)}`);
  }
};
