import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { features } from '../config/features';
import { siteConfig } from '../config/site.config';

export const prerender = true;

const escapeXml = (value: unknown) =>
  String(value).replace(
    /[<>&'"]/g,
    (character) =>
      ({
        '<': '&lt;',
        '>': '&gt;',
        '&': '&amp;',
        "'": '&apos;',
        '"': '&quot;',
      })[character]!,
  );

export function getStaticPaths() {
  return features.blog ? [{ params: { rss: 'rss' } }] : [];
}

export const GET: APIRoute = async () => {
  const posts = (await getCollection('blog')).filter(
    (post) => !post.data.draft,
  );
  const items = posts
    .map(
      (post) =>
        `<item><title>${escapeXml(post.data.title)}</title><link>${siteConfig.brand.url}/blog/${post.id}</link><description>${escapeXml(post.data.description)}</description></item>`,
    )
    .join('');
  return new Response(
    `<?xml version="1.0"?><rss version="2.0"><channel><title>${escapeXml(siteConfig.brand.name)}</title><link>${siteConfig.brand.url}/blog</link>${items}</channel></rss>`,
    {
      headers: { 'Content-Type': 'application/rss+xml' },
    },
  );
};
