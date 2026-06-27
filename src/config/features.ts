import type { FeatureFlags } from '../types/site';

export const features = {
  blog: false,
  pricing: false,
  faq: false,
  caseStudies: false,
  servicePages: false,
  testimonials: false,
  newsletter: false,
  languageSwitcher: false,
  analytics: false,
  cookieBanner: false,
  transitions: false,
} satisfies FeatureFlags;
