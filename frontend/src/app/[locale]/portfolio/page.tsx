import { ArrowRight, CheckCircle2, FolderKanban } from 'lucide-react';
import { PortfolioSlider } from '@/components/portfolio/PortfolioSlider';
import { AnimatedBadge } from '@/components/ui/AnimatedBadge';
import { Link } from '@/i18n/routing';
import { publicApi, PublicCmsItem } from '@/lib/api';

const FALLBACK_CASES: PublicCmsItem[] = [
  {
    id: 'case-1',
    entityType: 'case_study',
    slug: 'dhaka-retail-automation',
    title: 'Multi-Branch Retail POS & Inventory Automation',
    summary:
      'Problem: Manual Excel stock reconciliation across 6 outlets caused shrinkage. Solution: Cloud POS + Android/iOS Owner App.',
    body: '',
    roiMetrics: [
      { label: 'Time Saved', value: '15 hrs/week' },
      { label: 'Inventory Leakage', value: '-30%' },
    ],
  },
  {
    id: 'case-2',
    entityType: 'case_study',
    slug: 'd2c-ecommerce-bkash-sync',
    title: 'D2C E-Commerce + bKash, SSLCommerz & Courier Sync',
    summary:
      'Problem: Slow manual Steadfast/Pathao booking and payment verification delays. Solution: Next.js storefront + automated courier & payment webhooks.',
    body: '',
    roiMetrics: [
      { label: 'Order Processing', value: '3x Faster' },
      { label: 'Checkout Conversion', value: '+42%' },
    ],
  },
  {
    id: 'case-3',
    entityType: 'case_study',
    slug: 'clinic-diagnostic-saas',
    title: 'Diagnostic & Clinic Management Suite (Web + Mobile)',
    summary:
      'Problem: Paper lab slips and slow patient billing queues. Solution: Cloud Clinic ERP + Doctor/Patient Android & iOS Portal.',
    body: '',
    roiMetrics: [
      { label: 'Patient Billing', value: '60% Faster' },
      { label: 'Report Loss', value: '0%' },
    ],
  },
  {
    id: 'case-4',
    entityType: 'case_study',
    slug: 'uk-saas-crm-automation',
    title: 'Cross-Border SaaS Billing & Automated CRM Portal',
    summary:
      'Problem: Fragmented Stripe invoicing, Calendly leads, and manual onboarding. Solution: Unified SaaS Portal + Automated Lead-to-Invoice Pipeline.',
    body: '',
    roiMetrics: [
      { label: 'Ops Saved', value: '22 hrs/week' },
      { label: 'Lead Response', value: '< 5 mins' },
    ],
  },
];

export default async function PortfolioPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale = locale === 'bn' ? 'bn' : 'en';

  const res = await publicApi
    .listCms({ entityType: 'case_study', locale: typedLocale, limit: 24 })
    .catch(() => null);
  const items = res?.data && res.data.length > 0 ? res.data : FALLBACK_CASES;

  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
      <div className="max-w-3xl">
        <AnimatedBadge>Portfolio & Case Studies</AnimatedBadge>
        <h1 className="mt-4 text-4xl font-extrabold text-white">
          Real Projects Structured as Problem → Solution → Business ROI
        </h1>
        <p className="mt-4 text-slate-400">
          We measure success by hours saved, errors prevented, and revenue unlocked—not screenshots.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="mt-12 rounded-3xl border border-blue-500/20 bg-[#080e1e] p-12 text-center">
          <FolderKanban className="mx-auto h-10 w-10 text-sky-400" />
          <h2 className="mt-4 text-lg font-bold text-white">No Case Studies Published Yet</h2>
          <p className="mt-2 text-sm text-slate-400">
            Check back soon or book a consultation to see relevant industry examples.
          </p>
        </div>
      ) : (
        <div className="mt-12 space-y-10">
          <PortfolioSlider items={items} />

          <div className="grid gap-5 md:grid-cols-2">
          {items.map((cs) => (
            <div
              key={cs.id}
              className="flex flex-col justify-between rounded-3xl border border-blue-500/20 bg-[#080e1e] p-6 transition hover:border-sky-400/50 hover:shadow-[0_0_28px_rgba(37,99,235,0.2)]"
            >
              <div>
                <h2 className="text-xl font-bold text-white">{cs.title}</h2>
                <p className="mt-3 text-sm text-slate-400">{cs.summary}</p>
                {cs.roiMetrics && cs.roiMetrics.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-2">
                    {cs.roiMetrics.map((m, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-sky-400" />
                        {m.label}: {m.value}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-6 border-t border-blue-500/15 pt-4">
                <Link
                  href={`/portfolio/${cs.slug}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-400 hover:underline"
                >
                  Read Full Case Study <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ))}
          </div>
        </div>
      )}
    </main>
  );
}
