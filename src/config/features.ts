import type { FeatureFlags } from '../types/site';

export const features = {
  auth: true,
  dashboard: true,
  rewardsLedger: true,
  offerwalls: true,
  surveys: true,
  payouts: true,
  admin: true,
  referrals: false,
  leaderboard: false,
  blog: false,
  pricing: false,
  faq: true,
  caseStudies: false,
  servicePages: false,
  testimonials: false,
  newsletter: false,
  languageSwitcher: false,
  analytics: true,
  cookieBanner: true,
  transitions: false,
} satisfies FeatureFlags;
