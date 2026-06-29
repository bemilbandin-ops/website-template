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
    question: 'How do rewards work?',
    answer:
      'Open an eligible offer or survey while signed in and follow its requirements. The provider reports valid activity to PlayRewards, where you can track it on your dashboard.',
  },
  {
    question: 'Why is a reward pending?',
    answer:
      'Providers may review activity before confirming it. Pending points cannot be cashed out and may be rejected or reversed if the provider does not approve the activity.',
  },
  {
    question: 'Are offers and surveys guaranteed?',
    answer:
      'No. Availability, eligibility, tracking, and reward values vary by provider, country, profile, and the offer requirements.',
  },
  {
    question: 'When can I request a payout?',
    answer:
      'You can request a payout after your available balance reaches the displayed minimum. Requests are reviewed manually before payment.',
  },
  {
    question: 'What should I do if a reward is missing?',
    answer:
      "Wait for the provider's stated tracking period, then contact support with your account email, provider, offer name, completion date, and any proof requested. Never send your password.",
  },
];
