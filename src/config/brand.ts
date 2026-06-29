import type { BrandConfig } from '../types/site';

export const brand: BrandConfig = {
  name: 'PlayRewards',
  tagline: 'Earn rewards by completing eligible games, offers, and surveys.',
  description:
    'Track eligible game and survey rewards, then request a manually reviewed payout.',
  url: 'https://example.com',
  language: 'en',
  locale: 'en_US',
  swedishReady: true,
  logo: { type: 'text', text: 'PlayRewards', image: null },
  accentColor: { name: 'graphite', hex: '#20231f' },
  contact: { email: 'support@example.com', phone: '', address: '' },
};
