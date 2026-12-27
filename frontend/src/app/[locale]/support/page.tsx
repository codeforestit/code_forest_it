import { InquiryForm } from '@/components/contact/InquiryForm';
import { FaqAccordion, FaqEntry } from '@/components/support/FaqAccordion';
import { AnimatedBadge } from '@/components/ui/AnimatedBadge';
import { publicApi } from '@/lib/api';

const FALLBACK_FAQS: FaqEntry[] = [
  {
    id: 'faq-1',
    question: 'How fast do you deliver Productized Service packages?',
    answer:
      'Most productized packages (Business Websites, E-Commerce setups) launch within 10–21 days with fixed deliverables and transparent pricing.',
  },
  {
    id: 'faq-2',
    question: 'Do your SaaS products include Android & iOS apps?',
    answer:
      'Yes! Our flagship SaaS products include a cloud Web Dashboard along with dedicated Android & iOS mobile apps.',
  },
  {
    id: 'faq-3',
    question: 'What payment methods do you support in Bangladesh and globally?',
    answer:
      'For Bangladesh clients we support bKash, Nagad, SSLCommerz, and bank transfer (BDT). For international clients we support USD invoicing and cards.',
  },
];

export default async function SupportPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale = locale === 'bn' ? 'bn' : 'en';

  const res = await publicApi
    .listCms({ entityType: 'faq', locale: typedLocale, limit: 30 })
    .catch(() => null);

  const faqs: FaqEntry[] =
    res?.data && res.data.length > 0
      ? res.data.map((item) => ({
          id: item.id,
          question: item.title,
          answer: item.summary || item.body.replace(/<[^>]+>/g, ''),
        }))
      : FALLBACK_FAQS;

  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
      <div className="max-w-3xl">
        <AnimatedBadge>Support & FAQ</AnimatedBadge>
        <h1 className="mt-4 text-4xl font-extrabold text-white">How Can We Help You?</h1>
        <p className="mt-4 text-slate-400">
          Browse common answers below or submit a support ticket directly to our team.
        </p>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <h2 className="mb-4 text-xl font-bold text-white">Frequently Asked Questions</h2>
          <FaqAccordion items={faqs} />
        </div>
        <div className="lg:col-span-6">
          <h2 className="mb-4 text-xl font-bold text-white">Submit a Support Ticket</h2>
          <InquiryForm mode="support" />
        </div>
      </div>
    </main>
  );
}
