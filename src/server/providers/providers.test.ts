import assert from 'node:assert/strict';
import test from 'node:test';

import { createHmac } from 'node:crypto';

import { providerIsEnabled } from '../../config/providers.config.ts';
import { buildAdgemOfferwallUrl, verifyAdgemVerifier } from './adgem.ts';
import { buildBitlabsOfferwallUrl, verifyBitlabsHash } from './bitlabs.ts';
import {
  redactCallbackPayload,
  redactCallbackUrl,
} from './callbackProcessor.ts';
import {
  canonicalizeCallbackUrl,
  isCallbackIpAllowed,
} from './providerSecurity.ts';

test('builds encoded provider URLs with the stable internal user ID', () => {
  assert.equal(
    buildBitlabsOfferwallUrl({
      userId: 'user id/1',
      mode: 'surveys',
      token: 'public token',
    }),
    'https://web.bitlabs.ai/?uid=user+id%2F1&token=public+token&display_mode=surveys',
  );

  const adgem = new URL(
    buildAdgemOfferwallUrl({
      userId: 'user-id',
      appId: 'app-id',
      wallCode: 'wall-code',
    }),
  );
  assert.equal(adgem.searchParams.get('player_id'), 'user-id');
  assert.equal(adgem.searchParams.get('app_id'), 'app-id');
  assert.equal(adgem.searchParams.get('wall_code'), 'wall-code');
});

test('verifies provider signatures against the untouched callback URL', () => {
  const bitlabsBase =
    'https://example.com/callback?uid=user%2F1&val=500&tx=tx-1';
  const bitlabsHash = createHmac('sha1', 'bitlabs-secret')
    .update(bitlabsBase)
    .digest('hex');
  assert.equal(
    verifyBitlabsHash(`${bitlabsBase}&hash=${bitlabsHash}`, 'bitlabs-secret'),
    true,
  );
  assert.equal(
    verifyBitlabsHash(`${bitlabsBase}&hash=${bitlabsHash}`, 'wrong'),
    false,
  );

  const adgemBase =
    'https://example.com/callback?player_id=user-1&transaction_id=tx-2';
  const verifier = createHmac('sha256', 'adgem-secret')
    .update(adgemBase)
    .digest('hex');
  assert.equal(
    verifyAdgemVerifier(`${adgemBase}&verifier=${verifier}`, 'adgem-secret'),
    true,
  );
  assert.equal(
    verifyAdgemVerifier(`${adgemBase}&verifier=${verifier}`, 'wrong'),
    false,
  );
});

test('reconstructs the configured public callback URL behind a proxy', () => {
  assert.equal(
    canonicalizeCallbackUrl(
      'http://internal:4321/api/providers/bitlabs/callback?uid=user%2F1&val=500&tx=tx-1',
      'https://rewards.example/api/providers/bitlabs/callback',
    ),
    'https://rewards.example/api/providers/bitlabs/callback?uid=user%2F1&val=500&tx=tx-1',
  );
});

test('provider security rejects bad IPs and incomplete production config', () => {
  assert.equal(isCallbackIpAllowed('18.199.243.90', ['18.199.243.90']), true);
  assert.equal(isCallbackIpAllowed('203.0.113.10', ['18.199.243.90']), false);
  assert.equal(providerIsEnabled('BitLabs', [], [], true), false);
  assert.throws(
    () =>
      providerIsEnabled(
        'BitLabs',
        ['public-token', undefined, 'https://rewards.example/callback'],
        [],
        true,
      ),
    /BitLabs configuration is incomplete/,
  );
});

test('redacts callback secrets before persistence', () => {
  assert.deepEqual(
    redactCallbackPayload({
      transaction_id: 'tx-1',
      hash: 'signed-hash',
      verifier: 'signed-verifier',
      api_key: 'private-key',
      accessToken: 'private-token',
    }),
    {
      transaction_id: 'tx-1',
      hash: '[REDACTED]',
      verifier: '[REDACTED]',
      api_key: '[REDACTED]',
      accessToken: '[REDACTED]',
    },
  );
  assert.equal(
    redactCallbackUrl(
      'https://example.com/callback?transaction_id=tx-1&hash=signed-hash',
    ),
    'https://example.com/callback',
  );
});
