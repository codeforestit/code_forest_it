import { ArrowRight, BookOpen } from 'lucide-react';
import { AnimatedBadge } from '@/components/ui/AnimatedBadge';
import { Link } from '@/i18n/routing';
import { publicApi, PublicCmsItem } from '@/lib/api';

const FALLBACK_POSTS: PublicCmsItem[] = [
  {
    id: 'b1',
    entityType: 'blog_post',
    slug: 'why-roi-matters-in-business-software',
    title: 'Why Business ROI Matters More Than Lines of Code',
    summary:
      'How Bangladesh SMEs can avoid cheap broken scripts and measure software success in hours saved.',
    body: '',
    publishedAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'b2',
    entityType: 'blog_post',
    slug: 'productized-services-vs-custom-software',
    title: 'Productized Services vs. Custom Software: Which Fits Your Business?',
    summary:
      'A practical guide for founders comparing fixed-price rapid launch packages against tailored enterprise builds.',
    body: '',
    publishedAt: '2026-12-05T00:00:00Z',
  },
  {
    id: 'b3',
    entityType: 'blog_post',
    slug: 'why-web-android-ios-ecosystem-wins',
    title: 'Why Every Growing Business Needs Web + Android & iOS Apps Together',
    summary:
      'Desktop-only software slows down owners and field teams. Discover how a unified cloud ecosystem unlocks real-time control.',
    body: '',
    publishedAt: '2026-12-09T00:00:00Z',
  },
];

export default async function BlogPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale = locale === 'bn' ? 'bn' : 'en';

  const res = await publicApi
    .listCms({ entityType: 'blog_post', locale: typedLocale, limit: 20 })
    .catch(() => null);
  const posts = res?.data && res.data.length > 0 ? res.data : FALLBACK_POSTS;

  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
      <div className="max-w-3xl">
        <AnimatedBadge>Blog & Resources</AnimatedBadge>
        <h1 className="mt-4 text-4xl font-extrabold text-white">
          Automation Guides, ROI Playbooks & Product Updates
        </h1>
      </div>

      {posts.length === 0 ? (
        <div className="mt-12 rounded-3xl border border-blue-500/20 bg-[#080e1e] p-12 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-sky-400" />
          <h2 className="mt-4 text-lg font-bold text-white">No Articles Published Yet</h2>
          <p className="mt-2 text-sm text-slate-400">
            New ROI guides and product updates will appear here soon.
          </p>
        </div>
      ) : (
        <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <article
              key={post.id}
              className="flex flex-col justify-between rounded-3xl border border-blue-500/20 bg-[#080e1e] p-6 transition hover:border-sky-400/50 hover:shadow-[0_0_28px_rgba(37,99,235,0.2)]"
            >
              <div>
                <h2 className="text-xl font-bold text-white">{post.title}</h2>
                <p className="mt-3 text-sm text-slate-400">{post.summary}</p>
              </div>
              <div className="mt-6 border-t border-blue-500/15 pt-4">
                <Link
                  href={`/blog/${post.slug}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-400 hover:underline"
                >
                  Read Article <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
