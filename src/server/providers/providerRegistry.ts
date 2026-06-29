import { adgemProvider } from './adgem';
import { bitlabsProvider } from './bitlabs';

export const providerRegistry = {
  bitlabs: bitlabsProvider,
  adgem: adgemProvider,
} as const;
