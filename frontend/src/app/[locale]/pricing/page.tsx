import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { PriceTag } from '@/components/common/PriceTag';
import { AnimatedBadge } from '@/components/ui/AnimatedBadge';
import { Link } from '@/i18n/routing';
import { publicApi, PublicCmsItem } from '@/lib/api';

const FALLBACK_TIERS: PublicCmsItem[] = [
  {
    id: 'p1',
    entityType: 'pricing_tier',
    slug: 'starter-business-web',
    title: 'Starter Business Website',
    summary: 'Bilingual site + Admin CMS + SEO + WhatsApp lead tracking (10-day delivery).',
    body: '',
    pricing: { bdt: 35000, usd: 399, billingCycle: 'one_time', isStartingFrom: false },
  },
  {
    id: 'p2',
    entityType: 'pricing_tier',
    slug: 'growth-ecommerce-system',
    title: 'Growth E-Commerce Package',
    summary: 'Full storefront + bKash/Nagad/SSLCommerz + inventory & order dashboard.',
    body: '',
    pricing: { bdt: 55000, usd: 599, billingCycle: 'one_time', isStartingFrom: false },
  },
  {
    id: 'p3',
    entityType: 'pricing_tier',
    slug: 'forest-pos-monthly',
    title: 'ForestPOS SaaS (Monthly)',
    summary: 'Cloud Web Portal + Android & iOS Apps + Unlimited Invoices.',
    body: '',
    pricing: { bdt: 1500, usd: 19, billingCycle: 'monthly', isStartingFrom: false },
  },
];

export default async function PricingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale = locale === 'bn' ? 'bn' : 'en';
  const tCommon = await getTranslations('common');

  const res = await publicApi
    .listCms({ entityType: 'pricing_tier', locale: typedLocale, limit: 24 })
    .catch(() => null);
  const tiers = res?.data && res.data.length > 0 ? res.data : FALLBACK_TIERS;

  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
      <div className="max-w-3xl">
        <AnimatedBadge>Transparent Fixed-Tier Pricing</AnimatedBadge>
        <h1 className="mt-4 text-4xl font-extrabold text-white">
          Productized Packages & SaaS Subscriptions
        </h1>
        <p className="mt-4 text-slate-400">
          Switch between BDT (৳) and USD ($) in the top bar. Need custom enterprise scope? Request a
          tailored quote below.
        </p>
      </div>

      <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {tiers.map((tier, idx) => {
          const isFeatured = idx === 1;
          return (
            <div
              key={tier.id}
              className={`flex flex-col justify-between rounded-3xl p-6 transition ${
                isFeatured
                  ? 'border border-blue-400/50 bg-[#091229] shadow-[0_0_32px_rgba(37,99,235,0.22)]'
                  : 'border border-blue-500/20 bg-[#080e1e] hover:border-sky-400/40'
              }`}
            >
              <div>
                <span className="rounded-full border border-blue-400/25 bg-blue-500/15 px-3 py-1 text-xs font-semibold text-sky-300">
                  {tier.pricing?.billingCycle === 'monthly'
                    ? 'Monthly SaaS'
                    : tier.pricing?.billingCycle === 'yearly'
                      ? 'Yearly SaaS'
                      : 'Fixed Package'}
                </span>
                <h2 className="mt-4 text-xl font-bold text-white">{tier.title}</h2>
                <p className="mt-2 text-sm text-slate-400">{tier.summary}</p>
                <div className="mt-6">
                  <PriceTag pricing={tier.pricing} startingFromLabel={tCommon('startingFrom')} />
                </div>
              </div>

              <Link
                href={`/contact?package=${encodeURIComponent(tier.slug)}`}
                className="mt-8 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-5 py-2.5 text-sm font-bold text-white shadow-[0_0_20px_rgba(59,130,246,0.35)] transition hover:brightness-110"
              >
                <span>{tCommon('getStarted')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          );
        })}
      </div>

      <div className="mt-14 rounded-3xl border border-blue-500/30 bg-gradient-to-r from-[#081024] to-[#0a1634] p-8 shadow-[0_0_30px_rgba(37,99,235,0.12)] sm:flex sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Need Enterprise or Custom Software?</h2>
          <p className="mt-1 text-sm text-slate-400">
            Get a fixed-scope proposal and ROI breakdown tailored to your operations.
          </p>
        </div>
        <Link
          href="/contact?type=custom"
          className="mt-4 inline-block rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-6 py-3 text-sm font-bold text-white shadow-[0_0_22px_rgba(59,130,246,0.35)] transition hover:brightness-110 sm:mt-0"
        >
          {tCommon('requestQuote')}
        </Link>
      </div>
    </main>
  );
}
