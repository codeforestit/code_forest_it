import { ArrowRight, CheckCircle2, Globe, Smartphone } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { PriceTag } from '@/components/common/PriceTag';
import { SaasLiveDemoModal } from '@/components/saas/SaasLiveDemoModal';
import { Link } from '@/i18n/routing';
import { publicApi, PublicCmsItem } from '@/lib/api';

const FALLBACK_SAAS_MAP: Record<string, PublicCmsItem> = {
  'forest-pos-inventory': {
    id: 'saas-1',
    entityType: 'saas_product',
    slug: 'forest-pos-inventory',
    title: 'ForestPOS & Inventory',
    summary:
      'Cut inventory leakage by 30% and save 15 hours/week across Web, Android, and iOS.',
    body: '<p>Built for retail shops, multi-branch outlets, and wholesalers in Bangladesh and globally. Includes barcode billing, real-time stock alerts, supplier ledger, and bKash/Nagad/SSLCommerz readiness.</p>',
    pricing: { bdt: 1500, usd: 19, billingCycle: 'monthly', isStartingFrom: false },
    saasMeta: { prototypeUrl: 'https://demo.codeforestit.com/pos' },
    roiMetrics: [
      { label: 'Inventory Leakage', value: '-30%' },
      { label: 'Weekly Time Saved', value: '15 hrs' },
    ],
  },
};

export default async function SaasDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const typedLocale = locale === 'bn' ? 'bn' : 'en';
  const tCommon = await getTranslations('common');

  const res = await publicApi.getCmsBySlug('saas_product', slug, typedLocale).catch(() => null);
  const product = res?.data ?? FALLBACK_SAAS_MAP[slug];

  if (!product) {
    notFound();
  }

  const fallbackImages = [
    ...(product.saasMeta?.webPreviewUrl
      ? [{ url: product.saasMeta.webPreviewUrl, label: 'Web Dashboard' }]
      : []),
    ...(product.saasMeta?.androidPreviewUrl
      ? [{ url: product.saasMeta.androidPreviewUrl, label: 'Android App' }]
      : []),
    ...(product.saasMeta?.iosPreviewUrl
      ? [{ url: product.saasMeta.iosPreviewUrl, label: 'iOS App' }]
      : []),
    ...(product.galleryImages || []).map((img, i) => ({
      url: img.url,
      label: img.altText?.[typedLocale] || `Preview ${i + 1}`,
    })),
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
      <Link href="/saas" className="text-xs font-semibold text-sky-400 hover:underline">
        ← Back to SaaS Products Hub
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-blue-400/20 bg-blue-500/10 px-3 py-1 text-xs font-medium text-slate-200">
              <Globe className="h-3.5 w-3.5 text-sky-400" /> Web Portal
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-blue-400/20 bg-blue-500/10 px-3 py-1 text-xs font-medium text-slate-200">
              <Smartphone className="h-3.5 w-3.5 text-sky-400" /> Android App
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-blue-400/20 bg-blue-500/10 px-3 py-1 text-xs font-medium text-slate-200">
              <Smartphone className="h-3.5 w-3.5 text-sky-400" /> iOS App
            </span>
          </div>

          <h1 className="mt-4 text-4xl font-extrabold text-white">{product.title}</h1>
          <p className="mt-4 text-lg text-slate-400">{product.summary}</p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <SaasLiveDemoModal
              slug={product.slug}
              productTitle={product.title}
              prototypeUrl={product.saasMeta?.prototypeUrl}
              fallbackImages={fallbackImages}
              buttonLabel={tCommon('tryLiveDemo')}
            />
            <Link
              href={`/contact?type=saas&product=${encodeURIComponent(product.slug)}`}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-6 py-2.5 text-sm font-bold text-white shadow-[0_0_22px_rgba(59,130,246,0.35)] transition hover:brightness-110"
            >
              <span>{tCommon('getStarted')} / Request Onboarding</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {product.body && (
            <div
              className="prose prose-invert mt-10 max-w-none rounded-3xl border border-blue-500/20 bg-[#080e1e] p-6 text-slate-300"
              dangerouslySetInnerHTML={{ __html: product.body }}
            />
          )}
        </div>

        <aside className="space-y-6">
          <div className="rounded-3xl border border-blue-500/20 bg-[#080e1e] p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Subscription Pricing
            </p>
            <div className="mt-3">
              <PriceTag pricing={product.pricing} startingFromLabel={tCommon('startingFrom')} />
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Includes Web Dashboard + Android & iOS mobile apps + cloud hosting.
            </p>
            <Link
              href={`/contact?type=saas&product=${encodeURIComponent(product.slug)}`}
              className="mt-5 block w-full rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] py-2.5 text-center text-sm font-bold text-white shadow-[0_0_20px_rgba(59,130,246,0.35)] transition hover:brightness-110"
            >
              Request Onboarding
            </Link>
          </div>

          {product.roiMetrics && product.roiMetrics.length > 0 && (
            <div className="rounded-3xl border border-blue-500/20 bg-[#080e1e] p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Measured Business ROI
              </p>
              <ul className="mt-4 space-y-3">
                {product.roiMetrics.map((m, idx) => (
                  <li key={idx} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-slate-300">
                      <CheckCircle2 className="h-4 w-4 text-sky-400" />
                      {m.label}
                    </span>
                    <span className="font-bold text-sky-300">{m.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
