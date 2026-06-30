import { createHmac, timingSafeEqual } from 'node:crypto';

import { providersConfig } from '../../config/providers.config.ts';
import type {
  NormalizedProviderEvent,
  ProviderAdapter,
} from './provider.types.ts';
import {
  canonicalizeCallbackUrl,
  getCallbackIp,
  isCallbackIpAllowed,
} from './providerSecurity.ts';

export const buildBitlabsOfferwallUrl = (input: {
  userId: string;
  mode: 'offers' | 'surveys' | 'gaming';
  token: string;
}) => {
  const url = new URL('https://web.bitlabs.ai/');
  url.searchParams.set('uid', input.userId);
  url.searchParams.set('token', input.token);
  url.searchParams.set('display_mode', input.mode);
  return url.toString();
};

export const verifyBitlabsHash = (fullUrl: string, secret: string) => {
  const marker = '&hash=';
  const markerIndex = fullUrl.lastIndexOf(marker);
  if (!secret || markerIndex < 0) return false;

  const supplied = fullUrl.slice(markerIndex + marker.length);
  const expected = createHmac('sha1', secret)
    .update(fullUrl.slice(0, markerIndex))
    .digest('hex');
  if (!/^[a-f0-9]{40}$/i.test(supplied)) return false;
  return timingSafeEqual(
    Buffer.from(expected, 'hex'),
    Buffer.from(supplied, 'hex'),
  );
};

const normalizeBitlabsCallback = (request: Request) => {
  const params = new URL(request.url).searchParams;
  const rawPayload = Object.fromEntries(params);
  const userId = params.get('uid') ?? params.get('user_id');
  const providerTxId = params.get('tx') ?? params.get('transaction_id');
  const points = Math.abs(
    Number(params.get('val') ?? params.get('value') ?? params.get('reward')),
  );
  if (!userId || !providerTxId || !Number.isInteger(points) || points <= 0) {
    throw new Error('Missing or invalid BitLabs callback parameters');
  }

  const rawStatus = (
    params.get('status') ??
    params.get('state') ??
    'pending'
  ).toLowerCase();
  const activity = (
    params.get('activity') ??
    params.get('source') ??
    ''
  ).toLowerCase();
  const isChargeback =
    rawStatus.includes('reconcil') || rawStatus.includes('chargeback');
  const isBan = rawStatus.includes('ban') || activity.includes('ban');
  const status: NormalizedProviderEvent['status'] = isBan
    ? 'manual_review'
    : isChargeback
      ? 'chargeback'
      : rawStatus.includes('complete') || rawStatus.includes('confirm')
        ? 'confirmed'
        : rawStatus.includes('reject')
          ? 'rejected'
          : 'pending';

  return {
    provider: 'bitlabs' as const,
    providerEventId: params.get('event_id'),
    providerTxId,
    userId,
    eventType: (isBan
      ? 'ban'
      : isChargeback
        ? 'chargeback'
        : activity.includes('survey')
          ? 'survey'
          : 'offer') as 'ban' | 'chargeback' | 'survey' | 'offer',
    status,
    points,
    payoutUsd: params.get('usd') ?? params.get('payout'),
    offerId: params.get('offer_id'),
    offerName: params.get('offer_name'),
    taskId: params.get('task_id'),
    taskName: params.get('task_name'),
    rawPayload,
  };
};

export const bitlabsProvider: ProviderAdapter = {
  provider: 'bitlabs',
  isConfigured: () => providersConfig.bitlabs.enabled,
  buildOfferwallUrl: ({ userId, surface }) =>
    buildBitlabsOfferwallUrl({
      userId,
      mode: surface,
      token: providersConfig.bitlabs.token!,
    }),
  verifyCallback: async (request) => {
    const secret = providersConfig.bitlabs.appSecret;
    const signatureValid = Boolean(
      secret &&
      verifyBitlabsHash(
        canonicalizeCallbackUrl(
          request.url,
          providersConfig.bitlabs.callbackUrl,
        ),
        secret,
      ),
    );
    const ipAllowed = isCallbackIpAllowed(
      getCallbackIp(request),
      providersConfig.bitlabs.whitelistIps,
    );
    return {
      signatureValid,
      ipAllowed,
      rejectionReason: !ipAllowed
        ? 'BitLabs source IP is not allowed'
        : signatureValid
          ? undefined
          : 'Invalid BitLabs hash',
    };
  },
  normalizeCallback: async (request) => normalizeBitlabsCallback(request),
};
