import type { Service } from '../../types/content';

export const services: Service[] = [
  {
    slug: 'strategy',
    title: 'Strategy',
    description: 'Clarify the problem, priorities, and practical path forward.',
    details: [
      'Discovery and context',
      'Positioning and priorities',
      'Practical recommendations',
    ],
  },
  {
    slug: 'design',
    title: 'Design',
    description: 'Turn clear thinking into a coherent, usable experience.',
    details: [
      'Content structure',
      'Visual direction',
      'Responsive interface design',
    ],
  },
  {
    slug: 'delivery',
    title: 'Delivery',
    description: 'Build, refine, and prepare the work for a confident launch.',
    details: ['Implementation', 'Quality review', 'Launch preparation'],
  },
];
