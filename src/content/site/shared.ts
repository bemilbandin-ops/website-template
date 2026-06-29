import type { CTA, FAQ } from '../../types/content';

export const sharedCta: CTA = {
  title: 'Ready to start earning rewards?',
  description:
    'Create an account to see eligible offers and surveys. Availability varies by provider and country.',
  action: {
    label: 'Create account',
    href: '/account/register',
    variant: 'primary',
  },
};

export const sampleFaqs: FAQ[] = [
  {
    question: 'What kinds of projects are a good fit?',
    answer:
      'Replace this answer with a precise description of the work you want to attract.',
  },
  {
    question: 'How does the process begin?',
    answer: 'Replace this answer with your real enquiry and discovery process.',
  },
  {
    question: 'What should I include in an enquiry?',
    answer:
      'Ask for the context, timing, constraints, and outcome you need to assess the work.',
  },
];
