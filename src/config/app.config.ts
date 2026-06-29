export const appConfig = {
  name: 'PlayRewards',
  tagline: 'Get rewarded for eligible games and surveys.',
  defaultLocale: 'en-US',
  defaultCurrency: 'USD',
  supportEmail: import.meta.env.PUBLIC_SUPPORT_EMAIL ?? '',
  siteUrl: import.meta.env.PUBLIC_SITE_URL ?? 'http://localhost:4321',
} as const;
