import type { NavigationLink } from '../types/site';

export const navigation = {
  primary: [
    { label: 'About', href: '/about' },
    { label: 'Services', href: '/services' },
    { label: 'Work', href: '/work', feature: 'caseStudies' },
    { label: 'Journal', href: '/blog', feature: 'blog' },
  ],
  footer: [
    { label: 'About', href: '/about' },
    { label: 'Services', href: '/services' },
    { label: 'Contact', href: '/contact' },
    { label: 'Privacy', href: '/privacy' },
    { label: 'Terms', href: '/terms' },
  ],
} satisfies Record<'primary' | 'footer', NavigationLink[]>;
