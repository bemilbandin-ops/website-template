import type {
  Benefit,
  HeroContent,
  ProcessStep,
  SectionIntro,
} from '../../types/content';

export const homeHero: HeroContent = {
  title: 'A clearer foundation for your next website.',
  description:
    'A calm, flexible starting point for service businesses that value clarity, craft, and lasting structure.',
  actions: [
    { label: 'Explore services', href: '/services', variant: 'primary' },
    { label: 'Start a conversation', href: '/contact', variant: 'text' },
  ],
};

export const servicesIntro: SectionIntro = {
  label: 'Services',
  title: 'Focused support, shaped around the work.',
  description:
    'Replace these starting points with the services your business actually provides.',
};

export const benefitsIntro: SectionIntro = {
  label: 'Why this approach',
  title: 'Less noise. More useful structure.',
};

export const benefits: Benefit[] = [
  {
    title: 'Clear by default',
    description: 'Content, hierarchy, and next steps stay easy to understand.',
  },
  {
    title: 'Built to adapt',
    description: 'Reusable foundations make future changes smaller and safer.',
  },
  {
    title: 'Considered throughout',
    description:
      'Accessibility, performance, and detail are part of the baseline.',
  },
];

export const processIntro: SectionIntro = {
  label: 'Process',
  title: 'A straightforward way to move from question to outcome.',
};

export const process: ProcessStep[] = [
  {
    title: 'Understand',
    description:
      'Clarify the real need, the audience, and what success should look like.',
  },
  {
    title: 'Shape',
    description:
      'Choose the simplest useful direction and make the important decisions visible.',
  },
  {
    title: 'Deliver',
    description:
      'Build carefully, review the details, and leave a foundation that stays useful.',
  },
];
