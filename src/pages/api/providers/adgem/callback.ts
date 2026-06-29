import type { APIRoute } from 'astro';

import { adgemProvider } from '../../../../server/providers/adgem';
import { processProviderCallback } from '../../../../server/providers/callbackProcessor';
import { checkRateLimit } from '../../../../server/fraud/rateLimit';

export const GET: APIRoute = async ({ request }) => {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  if (!checkRateLimit(`callback:adgem:${ip}`, 120, 60_000)) {
    return new Response('Rate limit exceeded', { status: 429 });
  }
  try {
    const verification = await adgemProvider.verifyCallback(request);
    const event = await adgemProvider.normalizeCallback(request);
    const result = await processProviderCallback({
      request,
      verification,
      event,
    });
    if (result.ok) return new Response('OK');
    return new Response(result.reason, {
      status: result.status === 'rejected' ? 403 : 500,
    });
  } catch (error) {
    return new Response(
      error instanceof Error ? error.message : 'Invalid callback',
      { status: 400 },
    );
  }
};
