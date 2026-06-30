import { createHmac, timingSafeEqual } from 'node:crypto';

import { providersConfig } from '../../config/providers.config.ts';
import type { ProviderAdapter } from './provider.types.ts';
import {
  canonicalizeCallbackUrl,
  getCallbackIp,
  isCallbackIpAllowed,
} from './providerSecurity.ts';

export const buildAdgemOfferwallUrl = (input: {
  userId: string;
  appId: string;
  wallCode: string;
}) => {
  const url = new URL('https://api.adgem.com/v1/wall');
  url.searchParams.set('player_id', input.userId);
  url.searchParams.set('app_id', input.appId);
  url.searchParams.set('wall_code', input.wallCode);
  return url.toString();
};

export const verifyAdgemVerifier = (fullUrl: string, secret: string) => {
  const marker = '&verifier=';
  const markerIndex = fullUrl.lastIndexOf(marker);
  if (!secret || markerIndex < 0) return false;

  const supplied = fullUrl.slice(markerIndex + marker.length);
  const expected = createHmac('sha256', secret)
    .update(fullUrl.slice(0, markerIndex))
    .digest('hex');
  if (!/^[a-f0-9]{64}$/i.test(supplied)) return false;
  return timingSafeEqual(
    Buffer.from(expected, 'hex'),
    Buffer.from(supplied, 'hex'),
  );
};

const normalizeAdgemCallback = (request: Request) => {
  const params = new URL(request.url).searchParams;
  const rawPayload = Object.fromEntries(params);
  const userId = params.get('player_id');
  const providerTxId =
    params.get('transaction_id') ?? params.get('conversion_id');
  const points = Math.abs(Number(params.get('amount')));
  if (!userId || !providerTxId || !Number.isInteger(points) || points <= 0) {
    throw new Error('Missing or invalid AdGem callback parameters');
  }

  const rawStatus = (params.get('status') ?? 'confirmed').toLowerCase();
  const isChargeback =
    rawStatus.includes('chargeback') || rawStatus.includes('revers');
  return {
    provider: 'adgem' as const,
    providerEventId: params.get('request_id'),
    providerTxId,
    userId,
    eventType: (isChargeback ? 'chargeback' : 'offer') as
      | 'chargeback'
      | 'offer',
    status: isChargeback ? ('chargeback' as const) : ('confirmed' as const),
    points,
    payoutUsd: params.get('payout'),
    offerId: params.get('offer_id'),
    offerName: params.get('offer_name'),
    taskId: params.get('goal_id'),
    taskName: params.get('goal_name'),
    rawPayload,
  };
};

export const adgemProvider: ProviderAdapter = {
  provider: 'adgem',
  isConfigured: () => providersConfig.adgem.enabled,
  buildOfferwallUrl: ({ userId }) =>
    buildAdgemOfferwallUrl({
      userId,
      appId: providersConfig.adgem.appId!,
      wallCode: providersConfig.adgem.wallCode!,
    }),
  verifyCallback: async (request) => {
    const allowedIps = providersConfig.adgem.whitelistIps;
    const requestIp = getCallbackIp(request);
    const ipAllowed =
      (!providersConfig.adgem.requireIpAllowlist && !allowedIps.length) ||
      isCallbackIpAllowed(requestIp, allowedIps);
    const key = providersConfig.adgem.postbackKey;
    const signatureValid = Boolean(
      key &&
      verifyAdgemVerifier(
        canonicalizeCallbackUrl(request.url, providersConfig.adgem.callbackUrl),
        key,
      ),
    );
    return {
      signatureValid,
      ipAllowed,
      rejectionReason: !ipAllowed
        ? 'AdGem source IP is not allowed'
        : signatureValid
          ? undefined
          : 'Invalid AdGem verifier',
    };
  },
  normalizeCallback: async (request) => normalizeAdgemCallback(request),
};
