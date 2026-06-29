import type { Service } from '../../types/content';

export const services: Service[] = [
  {
    slug: 'games',
    title: 'Games',
    description: 'Complete eligible milestones in participating games.',
    details: ['Install eligible games', 'Complete listed milestones'],
  },
  {
    slug: 'surveys',
    title: 'Surveys',
    description: 'Answer available surveys when your profile is eligible.',
    details: ['Check eligibility', 'Complete provider surveys'],
  },
  {
    slug: 'offers',
    title: 'App offers',
    description: 'Try eligible apps and complete clearly listed actions.',
    details: ['Review requirements', 'Complete eligible actions'],
  },
];
