const isProduction =
  import.meta.env?.PROD ?? process.env.NODE_ENV === 'production';

const bitlabsToken =
  import.meta.env?.BITLABS_TOKEN ?? process.env.BITLABS_TOKEN;
const bitlabsAppSecret =
  import.meta.env?.BITLABS_APP_SECRET ?? process.env.BITLABS_APP_SECRET;
const bitlabsCallbackUrl =
  import.meta.env?.BITLABS_CALLBACK_URL ?? process.env.BITLABS_CALLBACK_URL;
const bitlabsWhitelistIp =
  import.meta.env?.BITLABS_WHITELIST_IP ?? process.env.BITLABS_WHITELIST_IP;

const adgemAppId = import.meta.env?.ADGEM_APP_ID ?? process.env.ADGEM_APP_ID;
const adgemWallCode =
  import.meta.env?.ADGEM_WALL_CODE ?? process.env.ADGEM_WALL_CODE;
const adgemPostbackKey =
  import.meta.env?.ADGEM_POSTBACK_KEY ?? process.env.ADGEM_POSTBACK_KEY;
const adgemCallbackUrl =
  import.meta.env?.ADGEM_CALLBACK_URL ?? process.env.ADGEM_CALLBACK_URL;
const adgemWhitelistIp =
  import.meta.env?.ADGEM_WHITELIST_IP ?? process.env.ADGEM_WHITELIST_IP;

const splitIps = (value?: string) =>
  value
    ?.split(',')
    .map((ip) => ip.trim())
    .filter(Boolean) ?? [];

export const providerIsEnabled = (
  name: string,
  required: readonly (string | undefined)[],
  productionRequired: readonly (string | undefined)[] = [],
  production = isProduction,
) => {
  const values = [...required, ...(production ? productionRequired : [])];
  if (!values.some(Boolean)) return false;
  if (production && values.some((value) => !value)) {
    throw new Error(`${name} configuration is incomplete`);
  }
  return required.every(Boolean);
};

const defaultBitlabsIps = [
  '20.76.54.40',
  '20.76.54.41',
  '20.76.54.42',
  '20.76.54.43',
  '20.76.54.44',
  '20.76.54.45',
  '20.76.54.46',
  '20.76.54.47',
  '18.199.243.90',
  '18.157.62.114',
  '18.193.24.206',
] as const;

export const providersConfig = {
  bitlabs: {
    enabled: providerIsEnabled('BitLabs', [
      bitlabsToken,
      bitlabsAppSecret,
      bitlabsCallbackUrl,
    ]),
    iframeBaseUrl: 'https://web.bitlabs.ai/',
    token: bitlabsToken,
    appSecret: bitlabsAppSecret,
    callbackUrl: bitlabsCallbackUrl,
    whitelistIps: bitlabsWhitelistIp
      ? splitIps(bitlabsWhitelistIp)
      : defaultBitlabsIps,
  },
  adgem: {
    enabled: providerIsEnabled(
      'AdGem',
      [adgemAppId, adgemWallCode, adgemPostbackKey, adgemCallbackUrl],
      [adgemWhitelistIp],
    ),
    iframeBaseUrl: 'https://api.adgem.com/v1/wall',
    appId: adgemAppId,
    wallCode: adgemWallCode,
    postbackKey: adgemPostbackKey,
    callbackUrl: adgemCallbackUrl,
    whitelistIps: splitIps(adgemWhitelistIp),
    requireIpAllowlist: isProduction,
  },
} as const;
