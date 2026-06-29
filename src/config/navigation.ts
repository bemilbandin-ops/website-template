import type { NavigationLink } from '../types/site';

export const navigation = {
  primary: [
    { label: 'Earn', href: '/earn', feature: 'offerwalls' },
    { label: 'Surveys', href: '/surveys', feature: 'surveys' },
    { label: 'Rewards', href: '/dashboard', feature: 'dashboard' },
    { label: 'FAQ', href: '/faq', feature: 'faq' },
    { label: 'Login', href: '/account/login', feature: 'auth' },
  ],
  footer: [
    { label: 'Earn', href: '/earn', feature: 'offerwalls' },
    { label: 'Surveys', href: '/surveys', feature: 'surveys' },
    { label: 'FAQ', href: '/faq', feature: 'faq' },
    { label: 'Support', href: '/contact' },
    { label: 'Privacy', href: '/privacy' },
    { label: 'Terms', href: '/terms' },
  ],
} satisfies Record<'primary' | 'footer', NavigationLink[]>;
