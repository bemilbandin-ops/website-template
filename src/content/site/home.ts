import type {
  Benefit,
  HeroContent,
  ProcessStep,
  SectionIntro,
} from '../../types/content';

export const homeHero: HeroContent = {
  title: 'Get rewarded for playing games.',
  description:
    'Complete eligible game offers and surveys, track every reward, and request a payout once your confirmed balance reaches the minimum.',
  actions: [
    { label: 'Start earning', href: '/account/register', variant: 'primary' },
    { label: 'View offers', href: '/earn', variant: 'text' },
  ],
};

export const servicesIntro: SectionIntro = {
  label: 'Ways to earn',
  title: 'Choose the tasks that fit you.',
  description:
    'Availability and reward values vary by provider, country, and eligibility.',
};

export const benefitsIntro: SectionIntro = {
  label: 'Clear by design',
  title: 'Know where every reward stands.',
};

export const benefits: Benefit[] = [
  {
    title: 'Transparent tracking',
    description: 'See pending, confirmed, and paid rewards in one account.',
  },
  {
    title: 'Manual payout review',
    description: 'Each cashout is reviewed before payment for account safety.',
  },
  {
    title: 'Provider verification',
    description:
      'Rewards are credited only after a verified provider callback.',
  },
];

export const processIntro: SectionIntro = {
  label: 'How it works',
  title: 'From signup to cashout in four clear steps.',
};

export const process: ProcessStep[] = [
  {
    title: 'Create an account',
    description:
      'Use one account to keep offers, surveys, and reward history together.',
  },
  {
    title: 'Complete an eligible task',
    description:
      'Choose an available game offer or survey and follow its requirements.',
  },
  {
    title: 'Track confirmation',
    description:
      'Pending rewards become available after the provider confirms them.',
  },
  {
    title: 'Request a payout',
    description:
      'Once you reach the minimum, submit a payout request for manual review.',
  },
];
