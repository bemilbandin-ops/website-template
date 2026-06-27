import type { FeatureFlags, NavigationLink } from '../types/site';

export const enabledLinks = (links: NavigationLink[], flags: FeatureFlags) =>
  links.filter((link) => !link.feature || flags[link.feature]);
