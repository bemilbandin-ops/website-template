import type { ButtonLink, SeoMetadata } from './site';

export interface HeroContent {
  title: string;
  description: string;
  actions: ButtonLink[];
}

export interface Service {
  slug: string;
  title: string;
  description: string;
  details: string[];
  seo?: SeoMetadata;
}

export interface Benefit {
  title: string;
  description: string;
}

export interface ProcessStep {
  title: string;
  description: string;
}

export interface FAQ {
  question: string;
  answer: string;
}

export interface Testimonial {
  quote: string;
  name: string;
  role?: string;
}

export interface CTA {
  title: string;
  description: string;
  action: ButtonLink;
}

export interface SectionIntro {
  label?: string;
  title: string;
  description?: string;
}
