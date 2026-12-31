import { notFound } from 'next/navigation';
import { Link } from '@/i18n/routing';
import { publicApi, PublicCmsItem } from '@/lib/api';

const FALLBACK_LEGAL: Record<string, PublicCmsItem> = {
  'privacy-policy': {
    id: 'l1',
    entityType: 'legal_page',
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    summary: 'How Code Forest IT collects, protects, and processes client inquiry data.',
    body: '<p>Code Forest IT collects only the contact and project details you voluntarily submit via our forms or discovery call scheduler. We never sell client data to third parties.</p>',
  },
  'terms-of-service': {
    id: 'l2',
    entityType: 'legal_page',
    slug: 'terms-of-service',
    title: 'Terms of Service',
    summary: 'Standard terms governing Code Forest IT productized services and SaaS usage.',
    body: '<p>All productized packages follow fixed deliverables and agreed timelines. Custom software milestones are governed by signed Statements of Work (SOW).</p>',
  },
  'refund-sla-policy': {
    id: 'l3',
    entityType: 'legal_page',
    slug: 'refund-sla-policy',
    title: 'Refund & SLA Policy',
    summary: 'Service-level uptime commitments and milestone-based refund terms.',
    body: '<p>SaaS subscriptions may be canceled prior to the next billing cycle. Productized service deposits cover initial discovery and architecture work.</p>',
  },
};

export default async function LegalPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const typedLocale = locale === 'bn' ? 'bn' : 'en';

  const res = await publicApi.getCmsBySlug('legal_page', slug, typedLocale).catch(() => null);
  const page = res?.data ?? FALLBACK_LEGAL[slug];

  if (!page) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:py-20">
      <Link href="/support" className="text-xs font-semibold text-sky-400 hover:underline">
        ← Support & Legal Center
      </Link>
      <h1 className="mt-4 text-3xl font-extrabold text-white sm:text-4xl">{page.title}</h1>
      {page.summary && <p className="mt-3 text-slate-400">{page.summary}</p>}
      <article
        className="prose prose-invert mt-8 max-w-none rounded-3xl border border-blue-500/20 bg-[#080e1e] p-8 text-slate-300"
        dangerouslySetInnerHTML={{ __html: page.body }}
      />
    </main>
  );
}
