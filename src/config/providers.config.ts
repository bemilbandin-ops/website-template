export const providersConfig = {
  bitlabs: {
    enabled: true,
    iframeBaseUrl: 'https://web.bitlabs.ai/',
    token: import.meta.env?.BITLABS_TOKEN ?? process.env.BITLABS_TOKEN,
    appSecret:
      import.meta.env?.BITLABS_APP_SECRET ?? process.env.BITLABS_APP_SECRET,
  },
  adgem: {
    enabled: true,
    iframeBaseUrl: 'https://api.adgem.com/v1/wall',
    appId: import.meta.env?.ADGEM_APP_ID ?? process.env.ADGEM_APP_ID,
    wallCode: import.meta.env?.ADGEM_WALL_CODE ?? process.env.ADGEM_WALL_CODE,
    postbackKey:
      import.meta.env?.ADGEM_POSTBACK_KEY ?? process.env.ADGEM_POSTBACK_KEY,
    whitelistIp:
      import.meta.env?.ADGEM_WHITELIST_IP ?? process.env.ADGEM_WHITELIST_IP,
  },
} as const;
