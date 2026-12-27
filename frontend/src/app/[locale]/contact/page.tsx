import { DiscoveryBookingForm } from '@/components/contact/DiscoveryBookingForm';
import { InquiryForm } from '@/components/contact/InquiryForm';
import { AnimatedBadge } from '@/components/ui/AnimatedBadge';

export default async function ContactPage({
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ type?: string; product?: string; package?: string; service?: string }>;
}) {
  const sp = await searchParams;

  const defaultService = sp.product
    ? `SaaS: ${sp.product}`
    : sp.package
      ? `Package: ${sp.package}`
      : sp.service || (sp.type === 'custom' ? 'Custom Software' : '');

  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
      <div className="max-w-3xl">
        <AnimatedBadge>Contact & Discovery Call</AnimatedBadge>
        <h1 className="mt-4 text-4xl font-extrabold text-white">
          Book a Free Consultation or Request a Quote
        </h1>
        <p className="mt-4 text-slate-400">
          Submit your project requirements below, chat directly via WhatsApp, or book a 30-min
          discovery call directly with your preferred date & time slot.
        </p>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <InquiryForm mode="service_quote" defaultService={defaultService} />
        </div>

        <div className="lg:col-span-5">
          <DiscoveryBookingForm defaultService={defaultService} />
        </div>
      </div>
    </main>
  );
}
