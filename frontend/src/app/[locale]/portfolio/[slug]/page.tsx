import { CheckCircle2 } from 'lucide-react';
import { notFound } from 'next/navigation';
import { Link } from '@/i18n/routing';
import { publicApi, PublicCmsItem } from '@/lib/api';

const FALLBACK_CASE_MAP: Record<string, PublicCmsItem> = {
  'dhaka-retail-automation': {
    id: 'case-1',
    entityType: 'case_study',
    slug: 'dhaka-retail-automation',
    title: 'Multi-Branch Retail POS & Inventory Automation',
    summary:
      'Problem: Manual Excel stock reconciliation across 6 outlets caused shrinkage. Solution: Cloud POS + Android/iOS Owner App.',
    body: '<p><strong>Problem:</strong> 6 retail outlets relied on end-of-day Excel sheets, leading to 30% inventory discrepancies and 15+ hours/week of manual billing reconciliation.</p><p><strong>Solution:</strong> Deployed ForestPOS with real-time barcode sync, branch transfer tracking, and mobile owner dashboards.</p><p><strong>Business ROI:</strong> Cut inventory leakage by 30% within 60 days and saved 15 hours/week.</p>',
    roiMetrics: [
      { label: 'Time Saved', value: '15 hrs/week' },
      { label: 'Inventory Leakage', value: '-30%' },
    ],
  },
  'd2c-ecommerce-bkash-sync': {
    id: 'case-2',
    entityType: 'case_study',
    slug: 'd2c-ecommerce-bkash-sync',
    title: 'D2C E-Commerce + bKash, SSLCommerz & Courier Sync',
    summary:
      'Problem: Slow manual Steadfast/Pathao booking and payment verification delays. Solution: Next.js storefront + automated courier & payment webhooks.',
    body: '<p><strong>Problem:</strong> A growing Dhaka fashion brand processed 250+ daily orders manually via spreadsheets, causing dispatch delays and checkout drop-offs.</p><p><strong>Solution:</strong> Engineered a fast Next.js storefront integrated with bKash/SSLCommerz and 1-click Steadfast & Pathao courier booking.</p><p><strong>Business ROI:</strong> 3x faster order dispatch and +42% mobile checkout conversion.</p>',
    roiMetrics: [
      { label: 'Order Processing', value: '3x Faster' },
      { label: 'Checkout Conversion', value: '+42%' },
    ],
  },
  'clinic-diagnostic-saas': {
    id: 'case-3',
    entityType: 'case_study',
    slug: 'clinic-diagnostic-saas',
    title: 'Diagnostic & Clinic Management Suite (Web + Mobile)',
    summary:
      'Problem: Paper lab slips and slow patient billing queues. Solution: Cloud Clinic ERP + Doctor/Patient Android & iOS Portal.',
    body: '<p><strong>Problem:</strong> A 3-branch diagnostic center struggled with lost paper lab reports, billing errors, and long front-desk queues.</p><p><strong>Solution:</strong> Built a unified Cloud Clinic ERP with QR-verified digital lab reports, doctor commission tracking, and SMS/WhatsApp report delivery.</p><p><strong>Business ROI:</strong> 60% faster patient check-in and 100% elimination of lost lab reports.</p>',
    roiMetrics: [
      { label: 'Patient Billing', value: '60% Faster' },
      { label: 'Report Loss', value: '0%' },
    ],
  },
  'uk-saas-crm-automation': {
    id: 'case-4',
    entityType: 'case_study',
    slug: 'uk-saas-crm-automation',
    title: 'Cross-Border SaaS Billing & Automated CRM Portal',
    summary:
      'Problem: Fragmented Stripe invoicing, Calendly leads, and manual onboarding. Solution: Unified SaaS Portal + Automated Lead-to-Invoice Pipeline.',
    body: '<p><strong>Problem:</strong> A UK-based B2B service firm lost 22 hours/week manually syncing Calendly bookings, CRM spreadsheets, and recurring client invoices.</p><p><strong>Solution:</strong> Built a custom Next.js + Express.js client portal with automated Calendly webhook sync, RBAC team inbox, and recurring billing.</p><p><strong>Business ROI:</strong> Saved 22 hours/week in operations and cut lead response time under 5 minutes.</p>',
    roiMetrics: [
      { label: 'Ops Saved', value: '22 hrs/week' },
      { label: 'Lead Response', value: '< 5 mins' },
    ],
  },
};

export default async function CaseStudyDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const typedLocale = locale === 'bn' ? 'bn' : 'en';

  const res = await publicApi.getCmsBySlug('case_study', slug, typedLocale).catch(() => null);
  const item = res?.data ?? FALLBACK_CASE_MAP[slug];

  if (!item) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:py-20">
      <Link href="/portfolio" className="text-xs font-semibold text-sky-400 hover:underline">
        ← Back to Portfolio
      </Link>

      <h1 className="mt-5 text-4xl font-extrabold text-white">{item.title}</h1>
      <p className="mt-4 text-lg text-slate-400">{item.summary}</p>

      {item.roiMetrics && item.roiMetrics.length > 0 && (
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {item.roiMetrics.map((m, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-blue-400/30 bg-blue-500/10 p-4"
            >
              <div className="flex items-center gap-1.5 text-xs font-medium text-sky-300">
                <CheckCircle2 className="h-4 w-4 text-sky-400" />
                <span>{m.label}</span>
              </div>
              <p className="mt-1 text-2xl font-extrabold text-white">{m.value}</p>
            </div>
          ))}
        </div>
      )}

      {item.body && (
        <article
          className="prose prose-invert mt-10 max-w-none rounded-3xl border border-blue-500/20 bg-[#080e1e] p-8 text-slate-300"
          dangerouslySetInnerHTML={{ __html: item.body }}
        />
      )}

      <div className="mt-12 rounded-3xl border border-blue-500/30 bg-gradient-to-r from-[#081024] to-[#0a1634] p-8 sm:flex sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Want similar ROI for your business?</h2>
          <p className="mt-1 text-sm text-slate-400">Let&apos;s map out your automation plan.</p>
        </div>
        <Link
          href="/contact"
          className="mt-4 inline-block rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-6 py-2.5 text-sm font-bold text-white shadow-[0_0_20px_rgba(59,130,246,0.35)] transition hover:brightness-110 sm:mt-0"
        >
          Book a Free Consultation
        </Link>
      </div>
    </main>
  );
}
