export interface FeatureFlags {
  auth: boolean;
  dashboard: boolean;
  rewardsLedger: boolean;
  offerwalls: boolean;
  surveys: boolean;
  payouts: boolean;
  admin: boolean;
  referrals: boolean;
  leaderboard: boolean;
  blog: boolean;
  pricing: boolean;
  faq: boolean;
  caseStudies: boolean;
  servicePages: boolean;
  testimonials: boolean;
  newsletter: boolean;
  languageSwitcher: boolean;
  analytics: boolean;
  cookieBanner: boolean;
  transitions: boolean;
}

export type FeatureKey = keyof FeatureFlags;

export interface NavigationLink {
  label: string;
  href: string;
  newTab?: boolean;
  feature?: FeatureKey;
}

export interface SocialLink extends NavigationLink {
  platform: string;
}

export interface ButtonLink extends NavigationLink {
  variant?: 'primary' | 'secondary' | 'text';
}

export interface SeoMetadata {
  title?: string;
  description?: string;
  canonical?: string;
  image?: string;
  noindex?: boolean;
}

export interface BrandConfig {
  name: string;
  tagline: string;
  description: string;
  url: string;
  language: string;
  locale: string;
  swedishReady: boolean;
  logo: { type: 'text' | 'image'; text: string; image: string | null };
  accentColor: { name: string; hex: string };
  contact: { email: string; phone: string; address: string };
}
