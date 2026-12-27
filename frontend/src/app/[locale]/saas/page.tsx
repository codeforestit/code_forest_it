import { ArrowRight, Globe, Smartphone } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { PriceTag } from '@/components/common/PriceTag';
import { AnimatedBadge } from '@/components/ui/AnimatedBadge';
import { Link } from '@/i18n/routing';
import { publicApi, PublicCmsItem } from '@/lib/api';

const FALLBACK_SAAS: PublicCmsItem[] = [
  {
    id: 'saas-1',
    entityType: 'saas_product',
    slug: 'forest-pos-inventory',
    title: 'ForestPOS & Inventory',
    summary:
      'Cut inventory leakage by 30% with real-time stock sync, barcode billing, and owner mobile apps.',
    body: '',
    pricing: { bdt: 1500, usd: 19, billingCycle: 'monthly', isStartingFrom: false },
    saasMeta: { prototypeUrl: 'https://demo.codeforestit.com/pos' },
    roiMetrics: [{ label: 'Inventory Leakage', value: '-30%' }],
  },
  {
    id: 'saas-2',
    entityType: 'saas_product',
    slug: 'forest-clinic-pharmacy',
    title: 'ForestCare Clinic & Pharmacy',
    summary:
      'Automate patient queues, digital prescriptions, and batch expiry alerts across Web & mobile.',
    body: '',
    pricing: { bdt: 2500, usd: 29, billingCycle: 'monthly', isStartingFrom: false },
    saasMeta: { prototypeUrl: 'https://demo.codeforestit.com/clinic' },
    roiMetrics: [{ label: 'Billing Time Saved', value: '12 hrs/wk' }],
  },
];

export default async function SaasHubPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale = locale === 'bn' ? 'bn' : 'en';
  const tCommon = await getTranslations('common');

  const res = await publicApi
    .listCms({ entityType: 'saas_product', locale: typedLocale, limit: 24 })
    .catch(() => null);
  const products = res?.data && res.data.length > 0 ? res.data : FALLBACK_SAAS;

  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
      <div className="max-w-3xl">
        <AnimatedBadge>Code Forest IT SaaS Ecosystem</AnimatedBadge>
        <h1 className="mt-4 text-4xl font-extrabold text-white">
          Ready-to-Deploy SaaS Across Web, Android & iOS
        </h1>
        <p className="mt-4 text-slate-400">
          Affordable fixed-tier subscription software built for Bangladesh and global workflows.
          Test any product with an interactive live demo before subscribing.
        </p>
      </div>

      <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {products.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-3xl border border-blue-500/20 bg-[#080e1e] p-6 transition hover:border-sky-400/50 hover:shadow-[0_0_28px_rgba(37,99,235,0.2)]"
          >
            <div>
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-blue-400/20 bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-slate-200">
                  <Globe className="h-3 w-3 text-sky-400" /> Web
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-blue-400/20 bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-slate-200">
                  <Smartphone className="h-3 w-3 text-sky-400" /> Android
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-blue-400/20 bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-slate-200">
                  <Smartphone className="h-3 w-3 text-sky-400" /> iOS
                </span>
              </div>

              <h2 className="mt-4 text-xl font-bold text-white">{item.title}</h2>
              <p className="mt-2 text-sm text-slate-400">{item.summary}</p>

              {item.roiMetrics && item.roiMetrics.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {item.roiMetrics.map((m, idx) => (
                    <span
                      key={idx}
                      className="rounded-full border border-blue-400/30 bg-blue-500/15 px-2.5 py-1 text-xs font-semibold text-sky-300"
                    >
                      {m.label}: {m.value}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-blue-500/15 pt-4">
              <PriceTag pricing={item.pricing} startingFromLabel={tCommon('startingFrom')} />
              <Link
                href={`/saas/${item.slug}`}
                className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-4 py-2 text-xs font-bold text-white shadow-[0_0_18px_rgba(59,130,246,0.35)] transition hover:brightness-110"
              >
                Explore <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
