import type { CTA, SectionIntro } from '../../types/content';

export const aboutIntro: SectionIntro = {
  label: 'About',
  title: 'A concise place to explain what you do and why it matters.',
  description:
    'Use this page to introduce the people, perspective, and principles behind the business without turning it into a corporate biography.',
};

export const aboutPrinciples = [
  {
    title: 'Clarity before decoration',
    description: 'Make the message useful before making it impressive.',
  },
  {
    title: 'Care in the details',
    description: 'Small decisions add up to trust, ease, and quality.',
  },
  {
    title: 'Built for the long term',
    description: 'Prefer flexible foundations over short-lived trends.',
  },
];

export const aboutCta: CTA = {
  title: 'Have a project in mind?',
  description: 'Share the context and the outcome you are working toward.',
  action: { label: 'Get in touch', href: '/contact', variant: 'primary' },
};
