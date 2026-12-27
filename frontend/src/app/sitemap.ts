import type { MetadataRoute } from 'next';
import { publicApi } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
  const staticPaths = ['', '/services', '/saas', '/portfolio', '/pricing', '/about', '/blog', '/contact', '/support'];

  const entries: MetadataRoute.Sitemap = [];
  for (const locale of ['en', 'bn']) {
    for (const path of staticPaths) {
      entries.push({
        url: `${siteUrl}/${locale}${path}`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: path === '' ? 1.0 : 0.8,
      });
    }
  }

  const dynamicTypes = [
    { entityType: 'blog_post', prefix: 'blog' },
    { entityType: 'saas_product', prefix: 'saas' },
    { entityType: 'case_study', prefix: 'portfolio' },
  ];

  await Promise.all(
    dynamicTypes.map(async ({ entityType, prefix }) => {
      const res = await publicApi.listCms({ entityType, locale: 'en', limit: 50 }).catch(() => null);
      for (const item of res?.data || []) {
        for (const locale of ['en', 'bn']) {
          entries.push({
            url: `${siteUrl}/${locale}/${prefix}/${item.slug}`,
            lastModified: item.publishedAt ? new Date(item.publishedAt) : new Date(),
            changeFrequency: 'weekly',
            priority: 0.7,
          });
        }
      }
    }),
  );

  return entries;
}
