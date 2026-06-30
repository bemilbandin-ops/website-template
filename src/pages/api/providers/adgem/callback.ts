import type { APIRoute } from 'astro';

import { adgemProvider } from '../../../../server/providers/adgem';
import { processProviderCallback } from '../../../../server/providers/callbackProcessor';
import { checkRateLimit } from '../../../../server/fraud/rateLimit';
import { reportServerError } from '../../../../server/reportError';

export const GET: APIRoute = async ({ request }) => {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  try {
    const verification = await adgemProvider.verifyCallback(request);
    const verificationStatus =
      verification.signatureValid && verification.ipAllowed
        ? 'verified'
        : 'rejected';
    if (
      !(await checkRateLimit(
        `callback:adgem:${verificationStatus}:${ip}`,
        120,
        60_000,
      ))
    ) {
      return new Response('Rate limit exceeded', { status: 429 });
    }
    const event = await adgemProvider.normalizeCallback(request);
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
    reportServerError('adgem-callback', error);
    return new Response('Invalid callback', { status: 400 });
  }
};
