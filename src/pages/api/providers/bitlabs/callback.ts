import type { APIRoute } from 'astro';

import { processProviderCallback } from '../../../../server/providers/callbackProcessor';
import { bitlabsProvider } from '../../../../server/providers/bitlabs';
import { checkRateLimit } from '../../../../server/fraud/rateLimit';
import { reportServerError } from '../../../../server/reportError';

export const GET: APIRoute = async ({ request }) => {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  try {
    const verification = await bitlabsProvider.verifyCallback(request);
    const verificationStatus =
      verification.signatureValid && verification.ipAllowed
        ? 'verified'
        : 'rejected';
    if (
      !(await checkRateLimit(
        `callback:bitlabs:${verificationStatus}:${ip}`,
        120,
        60_000,
      ))
    ) {
      return new Response('Rate limit exceeded', { status: 429 });
    }
    const event = await bitlabsProvider.normalizeCallback(request);
    const result = await processProviderCallback({
      request,
      verification,
      event,
    });
    if (result.ok) return new Response('OK');
    return new Response(
      result.status === 'rejected' ? 'Rejected' : 'Processing failed',
      { status: result.status === 'rejected' ? 403 : 500 },
    );
  } catch (error) {
    reportServerError('bitlabs-callback', error);
    return new Response('Invalid callback', { status: 400 });
  }
};
