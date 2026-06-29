import type { APIRoute } from 'astro';

import { processProviderCallback } from '../../../../server/providers/callbackProcessor';
import { bitlabsProvider } from '../../../../server/providers/bitlabs';
import { checkRateLimit } from '../../../../server/fraud/rateLimit';

export const GET: APIRoute = async ({ request }) => {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  if (!checkRateLimit(`callback:bitlabs:${ip}`, 120, 60_000)) {
    return new Response('Rate limit exceeded', { status: 429 });
  }
  try {
    const verification = await bitlabsProvider.verifyCallback(request);
    const event = await bitlabsProvider.normalizeCallback(request);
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
