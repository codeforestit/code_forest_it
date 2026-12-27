import { ArrowRight, Code2, Package, Smartphone } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { PriceTag } from '@/components/common/PriceTag';
import { AnimatedBadge } from '@/components/ui/AnimatedBadge';
import { Link } from '@/i18n/routing';
import { publicApi, PublicCmsItem } from '@/lib/api';

const DEFAULT_SERVICES: PublicCmsItem[] = [
  {
    id: 's1',
    entityType: 'service',
    slug: 'productized-business-website',
    title: 'Productized Business Website + Admin CMS',
    summary: 'Bilingual high-converting website with CMS, SEO, and WhatsApp lead tracking.',
    body: '',
    pricing: { bdt: 35000, usd: 399, billingCycle: 'one_time', isStartingFrom: true },
  },
  {
    id: 's2',
    entityType: 'service',
    slug: 'mobile-app-android-ios',
    title: 'Mobile App Development (Android & iOS)',
    summary: 'Cross-platform mobile apps connected to your cloud dashboard and payment gateways.',
    body: '',
    pricing: { bdt: 120000, usd: 1299, billingCycle: 'one_time', isStartingFrom: true },
  },
  {
    id: 's3',
    entityType: 'service',
    slug: 'custom-enterprise-automation',
    title: 'Custom Software & API Automation',
    summary: 'Bespoke ERP, CRM, billing, and third-party API integrations built for scale.',
    body: '',
    pricing: { bdt: 180000, usd: 1999, billingCycle: 'one_time', isStartingFrom: true },
  },
];

export default async function ServicesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale = locale === 'bn' ? 'bn' : 'en';
  const tCommon = await getTranslations('common');

  const res = await publicApi
    .listCms({ entityType: 'service', locale: typedLocale, limit: 12 })
    .catch(() => null);
  const services = res?.data && res.data.length > 0 ? res.data : DEFAULT_SERVICES;

  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
      <div className="max-w-3xl">
        <AnimatedBadge>Services & Productized Packages</AnimatedBadge>
        <h1 className="mt-4 text-4xl font-extrabold text-white">
          Predictable Scope, Clear Deliverables & Measurable ROI
        </h1>
        <p className="mt-4 text-slate-400">
          Choose a fixed-price productized package for rapid launch, or partner with us for custom
          Web, Android & iOS engineering.
        </p>
      </div>

      <div className="mt-12 grid gap-5 md:grid-cols-3">
        <div className="rounded-3xl border border-blue-500/20 bg-[#080e1e] p-6 transition hover:border-sky-400/40">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-500/15 text-sky-400">
            <Package className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-white">Productized Packages</h2>
          <p className="mt-2 text-sm text-slate-400">
            Fixed scope, transparent pricing, and 2–4 week turnaround for SMEs & startups.
          </p>
        </div>
        <div className="rounded-3xl border border-blue-500/20 bg-[#080e1e] p-6 transition hover:border-sky-400/40">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-500/15 text-sky-400">
            <Smartphone className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-white">Mobile Apps (Android & iOS)</h2>
          <p className="mt-2 text-sm text-slate-400">
            Dedicated mobile apps so business owners and staff can operate from anywhere.
          </p>
        </div>
        <div className="rounded-3xl border border-blue-500/20 bg-[#080e1e] p-6 transition hover:border-sky-400/40">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-500/15 text-sky-400">
            <Code2 className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-white">Custom Software</h2>
          <p className="mt-2 text-sm text-slate-400">
            Bespoke web platforms, API integrations, and enterprise automation.
          </p>
        </div>
      </div>

      <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {services.map((srv) => (
          <div
            key={srv.id}
            className="flex flex-col justify-between rounded-3xl border border-blue-500/20 bg-[#080e1e] p-6 transition hover:border-sky-400/50 hover:shadow-[0_0_28px_rgba(37,99,235,0.2)]"
          >
            <div>
              <h3 className="text-xl font-bold text-white">{srv.title}</h3>
              <p className="mt-2 text-sm text-slate-400">{srv.summary}</p>
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-blue-500/15 pt-4">
              <PriceTag pricing={srv.pricing} startingFromLabel={tCommon('startingFrom')} />
              <Link
                href={`/contact?service=${encodeURIComponent(srv.slug)}`}
                className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-4 py-1.5 text-xs font-bold text-white shadow-[0_0_18px_rgba(59,130,246,0.35)] transition hover:brightness-110"
              >
                {tCommon('getStarted')} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
