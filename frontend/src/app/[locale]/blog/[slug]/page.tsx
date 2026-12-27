import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Link } from '@/i18n/routing';
import { publicApi, PublicCmsItem } from '@/lib/api';

const FALLBACK_POST_MAP: Record<string, PublicCmsItem> = {
  'why-roi-matters-in-business-software': {
    id: 'b1',
    entityType: 'blog_post',
    slug: 'why-roi-matters-in-business-software',
    title: 'Why Business ROI Matters More Than Lines of Code',
    summary:
      'How Bangladesh SMEs can avoid cheap broken scripts and measure software success in hours saved.',
    body: '<p>Buying software solely on the lowest quote often leads to hidden costs, downtime, and zero mobile support. At Code Forest IT, every project starts with measurable ROI: hours saved per week, reduced stock shrinkage, and faster customer checkout.</p><p>Before choosing a vendor, ask how many manual hours the tool eliminates each week and whether your team can monitor operations from Android and iOS.</p>',
    seo: {
      metaTitle: 'Why Business ROI Matters More Than Lines of Code | Code Forest IT',
      metaDescription:
        'Learn how ROI-first software engineering saves time and cuts operational costs.',
    },
    publishedAt: '2026-12-01T00:00:00Z',
  },
  'productized-services-vs-custom-software': {
    id: 'b2',
    entityType: 'blog_post',
    slug: 'productized-services-vs-custom-software',
    title: 'Productized Services vs. Custom Software: Which Fits Your Business?',
    summary:
      'A practical guide for founders comparing fixed-price rapid launch packages against tailored enterprise builds.',
    body: '<p>Traditional custom software often suffers from scope creep and unpredictable timelines. Productized services solve this by offering standardized, fixed-scope packages with clear pricing and fast delivery.</p><p>Choose a Productized Package when you need a proven Business Website, E-Commerce store with bKash/SSLCommerz, or CRM setup within 2–3 weeks. Choose Custom Software when your workflow requires bespoke API integrations or proprietary automation.</p>',
    seo: {
      metaTitle: 'Productized Services vs. Custom Software | Code Forest IT',
      metaDescription:
        'Compare fixed-scope productized packages and custom software development for your business.',
    },
    publishedAt: '2026-12-05T00:00:00Z',
  },
  'why-web-android-ios-ecosystem-wins': {
    id: 'b3',
    entityType: 'blog_post',
    slug: 'why-web-android-ios-ecosystem-wins',
    title: 'Why Every Growing Business Needs Web + Android & iOS Apps Together',
    summary:
      'Desktop-only software slows down owners and field teams. Discover how a unified cloud ecosystem unlocks real-time control.',
    body: '<p>Many local business tools trap owners behind a single office PC. When stock drops, an order arrives, or a branch needs approval, waiting until evening costs real revenue.</p><p>Every flagship SaaS product at Code Forest IT combines a Cloud Web Dashboard with dedicated Android & iOS apps—giving owners instant visibility anywhere.</p>',
    seo: {
      metaTitle: 'Web + Android & iOS Ecosystem for Businesses | Code Forest IT',
      metaDescription:
        'Why cross-platform SaaS across Web, Android, and iOS outperforms desktop-only business tools.',
    },
    publishedAt: '2026-12-09T00:00:00Z',
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const typedLocale = locale === 'bn' ? 'bn' : 'en';
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

  const res = await publicApi.getCmsBySlug('blog_post', slug, typedLocale).catch(() => null);
  const post = res?.data ?? FALLBACK_POST_MAP[slug];

  if (!post) {
    return { title: 'Article Not Found | Code Forest IT' };
  }

  return {
    title: post.seo?.metaTitle || `${post.title} | Code Forest IT`,
    description: post.seo?.metaDescription || post.summary,
    alternates: {
      canonical: `${siteUrl}/${typedLocale}/blog/${slug}`,
      languages: {
        en: `${siteUrl}/en/blog/${slug}`,
        bn: `${siteUrl}/bn/blog/${slug}`,
        'x-default': `${siteUrl}/en/blog/${slug}`,
      },
    },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const typedLocale = locale === 'bn' ? 'bn' : 'en';

  const res = await publicApi.getCmsBySlug('blog_post', slug, typedLocale).catch(() => null);
  const post = res?.data ?? FALLBACK_POST_MAP[slug];

  if (!post) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:py-20">
      <Link href="/blog" className="text-xs font-semibold text-sky-400 hover:underline">
        ← Back to Blog
      </Link>

      <h1 className="mt-5 text-3xl font-extrabold text-white sm:text-4xl">{post.title}</h1>
      {post.summary && <p className="mt-4 text-lg text-slate-400">{post.summary}</p>}

      {post.body && (
        <article
          className="prose prose-invert mt-8 max-w-none rounded-3xl border border-blue-500/20 bg-[#080e1e] p-8 text-slate-300"
          dangerouslySetInnerHTML={{ __html: post.body }}
        />
      )}
    </main>
  );
}
