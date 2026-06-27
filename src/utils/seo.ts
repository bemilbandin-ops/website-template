import { siteConfig } from '../config/site.config';
import type { SeoMetadata } from '../types/site';

export const absoluteUrl = (path: string) =>
  new URL(path, siteConfig.brand.url).toString();

export const resolveSeo = (metadata: SeoMetadata = {}) => ({
  title: metadata.title
    ? siteConfig.seo.titleTemplate.replace('%s', metadata.title)
    : siteConfig.seo.defaultTitle,
  description: metadata.description ?? siteConfig.seo.defaultDescription,
  canonical: metadata.canonical ?? siteConfig.brand.url,
  image: absoluteUrl(metadata.image ?? siteConfig.seo.defaultImage),
  noindex: metadata.noindex ?? false,
});
