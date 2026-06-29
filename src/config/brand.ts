import type { BrandConfig } from '../types/site';
import { appConfig } from './app.config';

export const brand: BrandConfig = {
  name: 'PlayRewards',
  tagline: 'Earn rewards by completing eligible games, offers, and surveys.',
  description:
    'Track eligible game and survey rewards, then request a manually reviewed payout.',
  url: appConfig.siteUrl,
  language: 'en',
  locale: 'en_US',
  swedishReady: true,
  logo: { type: 'text', text: 'PlayRewards', image: null },
  accentColor: { name: 'chartreuse', hex: '#d8ff3e' },
  contact: { email: appConfig.supportEmail, phone: '', address: '' },
};
