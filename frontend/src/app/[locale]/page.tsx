import {
  ArrowRight,
  Calendar,
  Clock,
  Code2,
  Cpu,
  CreditCard,
  Database,
  Globe,
  Headphones,
  Layers,
  Mail,
  MessageCircle,
  Package,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { PriceTag } from '@/components/common/PriceTag';
import { InquiryForm } from '@/components/contact/InquiryForm';
import { TestimonialsCarousel } from '@/components/home/TestimonialsCarousel';
import { WhatWeDoAccordion } from '@/components/home/WhatWeDoAccordion';
import { PortfolioSlider } from '@/components/portfolio/PortfolioSlider';
import { AnimatedBadge } from '@/components/ui/AnimatedBadge';
import { Link } from '@/i18n/routing';
import { publicApi, PublicCmsItem } from '@/lib/api';

const FALLBACK_SERVICES: PublicCmsItem[] = [
  {
    id: 's1',
    entityType: 'service',
    slug: 'productized-business-website',
    title: 'Productized Business Website',
    summary: 'Fixed-scope, SEO-ready bilingual site with Admin CMS in 10–14 days.',
    body: '',
    pricing: { bdt: 35000, usd: 499, billingCycle: 'one_time', isStartingFrom: true },
  },
  {
    id: 's2',
    entityType: 'service',
    slug: 'custom-web-mobile-app',
    title: 'Custom Web & Mobile App (Android/iOS)',
    summary: 'Tailored automation, API integrations & cross-platform mobile apps.',
    body: '',
    pricing: { bdt: 120000, usd: 1800, billingCycle: 'one_time', isStartingFrom: true },
  },
];

const FALLBACK_SAAS: PublicCmsItem[] = [
  {
    id: 'saas-1',
    entityType: 'saas_product',
    slug: 'forest-pos-inventory',
    title: 'ForestPOS & Inventory',
    summary: 'Cut inventory leakage by 30% across Web, Android & iOS.',
    body: '',
    pricing: { bdt: 1500, usd: 19, billingCycle: 'monthly', isStartingFrom: false },
  },
];

const FALLBACK_CASES: PublicCmsItem[] = [
  {
    id: 'case-1',
    entityType: 'case_study',
    slug: 'dhaka-retail-automation',
    title: 'Multi-Branch Retail POS & Inventory Automation',
    summary: 'Eliminated manual Excel stock reconciliation across 6 outlets.',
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
    summary: 'Automated 250+ daily orders with Steadfast & Pathao courier webhooks.',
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
    summary: 'QR-verified digital lab reports & automated patient billing across 3 branches.',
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
    summary: 'Unified discovery call bookings, RBAC CRM inbox, and recurring Stripe invoicing.',
    body: '',
    roiMetrics: [
      { label: 'Ops Saved', value: '22 hrs/week' },
      { label: 'Lead Response', value: '< 5 mins' },
    ],
  },
];

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale = locale === 'bn' ? 'bn' : 'en';
  const tNav = await getTranslations('nav');
  const tCommon = await getTranslations('common');

  const [settingsRes, servicesRes, saasRes, casesRes] = await Promise.allSettled([
    publicApi.getSiteSettings(typedLocale),
    publicApi.listCms({ entityType: 'service', locale: typedLocale, limit: 3 }),
    publicApi.listCms({ entityType: 'saas_product', locale: typedLocale, limit: 3 }),
    publicApi.listCms({ entityType: 'case_study', locale: typedLocale, limit: 6 }),
  ]);

  const settings = settingsRes.status === 'fulfilled' ? settingsRes.value.data : undefined;
  const services =
    servicesRes.status === 'fulfilled' && servicesRes.value.data?.length
      ? servicesRes.value.data
      : FALLBACK_SERVICES;
  const saasProducts =
    saasRes.status === 'fulfilled' && saasRes.value.data?.length
      ? saasRes.value.data
      : FALLBACK_SAAS;
  const caseStudies =
    casesRes.status === 'fulfilled' && casesRes.value.data?.length
      ? casesRes.value.data
      : FALLBACK_CASES;

  const heroTitle =
    settings?.heroTitle ||
    (typedLocale === 'bn' ? 'ব্যবসায়িক ROI-এর জন্য আধুনিক সফটওয়্যার' : 'Building the Future of Business ROI');
  const heroSubtitle =
    settings?.heroSubtitle ||
    (typedLocale === 'bn'
      ? 'প্রোডাক্টাইজড সার্ভিস, কাস্টম সফটওয়্যার ও ক্রস-প্ল্যাটফর্ম SaaS সমাধান—ওয়েব, অ্যান্ড্রয়েড ও আইওএস-এ।'
      : 'Code Forest IT delivers productized software, custom engineering, and multi-platform SaaS across Web, Android & iOS—engineered for measurable business ROI.');

  const featuredOfferings = [...services, ...saasProducts].slice(0, 3);

  return (
    <main className="relative overflow-hidden bg-[#04070f] text-slate-100">
      {/* 1. Asymmetric Electric-Blue Agency Hero */}
      <section className="relative mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 lg:pt-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-32 top-0 h-[440px] w-[440px] rounded-full bg-blue-600/20 blur-[130px]"
        />

        <div className="relative grid items-center gap-12 lg:grid-cols-12">
          {/* Left Hero Copy */}
          <div className="lg:col-span-6">
            <AnimatedBadge>
              {typedLocale === 'bn' ? 'সফটওয়্যার ও SaaS ইঞ্জিনিয়ারিং' : 'ROI-First Software & SaaS Agency'}
            </AnimatedBadge>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl lg:leading-[1.08]">
              {heroTitle}
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">
              {heroSubtitle}
            </p>

            {/* Primary Gradient Pill + Secondary Outline Pill */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-6 py-3 text-sm font-bold text-white shadow-[0_0_28px_rgba(59,130,246,0.45)] transition hover:brightness-110"
              >
                {tNav('bookCall')} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/saas"
                className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-[#080f22] px-6 py-3 text-sm font-semibold text-white transition hover:border-sky-400 hover:text-sky-300"
              >
                {tCommon('exploreSaas')}
              </Link>
            </div>

            {/* 3 Inline Capability Highlights */}
            <div className="mt-10 grid grid-cols-3 gap-4 border-t border-blue-500/15 pt-6">
              <div className="flex items-start gap-2.5">
                <Package className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <span className="text-xs font-medium text-slate-300">
                  Productized Fixed-Tier Packages
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Layers className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <span className="text-xs font-medium text-slate-300">
                  Web, Android & iOS SaaS
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Code2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <span className="text-xs font-medium text-slate-300">
                  Custom API & Automation
                </span>
              </div>
            </div>
          </div>

          {/* Right Hero 3D Studio Visual */}
          <div className="relative lg:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border border-blue-500/25 bg-[#060b18] p-2 shadow-[0_30px_80px_rgba(37,99,235,0.22)]">
              <img
                src="/images/hero-3d.jpg"
                alt="Code Forest IT 3D Software & SaaS Architecture"
                className="aspect-[4/3] w-full rounded-2xl object-cover"
              />
              <div className="pointer-events-none absolute inset-0 rounded-3xl ring-1 ring-inset ring-white/10" />
            </div>
          </div>
        </div>
      </section>

      {/* 2. NextUI Glassmorphic Trusted Ecosystem Band */}
      <section className="relative py-16">
        {/* Soft Feathered Atmospheric Glow (no harsh hard edges) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(37,99,235,0.28)_0%,_rgba(14,165,233,0.1)_42%,_transparent_75%)]"
        />

        <div className="relative mx-auto max-w-7xl px-4 text-center sm:px-6">
          <div className="rounded-3xl border border-blue-400/20 bg-[#070e21]/75 px-6 py-8 shadow-[0_20px_60px_rgba(3,10,30,0.75)] backdrop-blur-xl sm:px-10">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-sky-300">
              <Sparkles className="h-3 w-3" /> Trusted Stack & Integrations
            </span>
            <h2 className="mt-3 text-xl font-extrabold text-white sm:text-2xl">
              Trusted Technology & Payment Ecosystem
            </h2>
            <p className="mt-1.5 text-xs text-slate-400 sm:text-sm">
              Production-grade engineering built for Bangladesh & Global businesses
            </p>

            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { name: 'Next.js 15', tag: 'SSR & ISR', icon: Globe },
                { name: 'Express.js', tag: 'Layered API', icon: Cpu },
                { name: 'MongoDB Atlas', tag: 'Cloud DB', icon: Database },
                { name: 'Android & iOS', tag: 'Mobile Apps', icon: Smartphone },
                { name: 'bKash · SSL', tag: 'BD Payments', icon: CreditCard },
                { name: 'Stripe · Booking', tag: 'Global Sync', icon: Calendar },
              ].map(({ name, tag, icon: Icon }) => (
                <div
                  key={name}
                  className="group flex flex-col items-center justify-center rounded-2xl border border-blue-500/20 bg-[#0a132a]/80 p-3.5 text-center transition duration-300 hover:-translate-y-0.5 hover:border-sky-400/50 hover:bg-[#0d1936] hover:shadow-[0_0_24px_rgba(56,189,248,0.22)]"
                >
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-blue-400/25 bg-blue-500/15 text-sky-400 transition group-hover:scale-105 group-hover:bg-blue-500/25 group-hover:text-sky-300">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="mt-2.5 text-xs font-bold text-white">{name}</span>
                  <span className="mt-0.5 text-[10px] font-medium text-slate-400">{tag}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. About Us Split Editorial Section */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="grid items-start gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              About Us
            </h2>
          </div>
          <div className="lg:col-span-7">
            <p className="text-lg leading-relaxed text-slate-300 sm:text-2xl sm:leading-snug">
              We don’t just sell lines of code —{' '}
              <span className="text-white font-semibold">
                we engineer measurable Business ROI.
              </span>{' '}
              Bridging the gap between overpriced custom agencies and unreliable scripts, we build{' '}
              <span className="text-sky-300">
                predictable productized systems and cross-platform SaaS
              </span>{' '}
              that save 15+ hours every week.
            </p>
          </div>
        </div>
      </section>

      {/* 4. What We Do (Interactive NextUI Accordion + Studio Card) */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-extrabold text-white sm:text-4xl">What We Do</h2>
          <p className="mt-2 text-sm text-slate-400">
            Comprehensive software & SaaS solutions across Bangladesh and global markets
          </p>
        </div>
        <WhatWeDoAccordion />
      </section>

      {/* 5. Featured Projects & Offerings + Portfolio Slider */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
              Featured Packages & Projects
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">
              Transparent pricing in BDT (৳) & USD ($) with real ROI case studies.
            </p>
          </div>
          <Link href="/pricing" className="text-xs font-semibold text-sky-400 hover:underline">
            View all pricing →
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {featuredOfferings.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-3xl border border-blue-500/20 bg-[#080e1e] p-6 transition hover:border-sky-400/50 hover:shadow-[0_0_30px_rgba(37,99,235,0.2)]"
            >
              <div>
                <span className="rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-1 text-[11px] font-semibold text-sky-300">
                  {item.entityType === 'saas_product' ? 'SaaS Product' : 'Service Package'}
                </span>
                <h3 className="mt-4 text-lg font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-400">{item.summary}</p>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-blue-500/15 pt-4">
                <PriceTag pricing={item.pricing} startingFromLabel={tCommon('startingFrom')} />
                <Link
                  href={item.entityType === 'saas_product' ? `/saas/${item.slug}` : '/services'}
                  className="text-xs font-bold text-sky-300 hover:text-white"
                >
                  Details →
                </Link>
              </div>
            </div>
          ))}
        </div>

        {caseStudies.length > 0 && (
          <div className="mt-8">
            <PortfolioSlider items={caseStudies} compact />
          </div>
        )}
      </section>

      {/* 6. Happy Customers Carousel + 4 Value Pillars */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <TestimonialsCarousel />

        <div className="relative mt-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-0 h-56 w-[620px] -translate-x-1/2 rounded-full bg-blue-600/20 blur-[110px]"
          />
          <h2 className="relative text-center text-3xl font-extrabold text-white sm:text-4xl">
            Why Founders Choose Code Forest IT
          </h2>
          <div className="relative mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Sparkles,
                title: 'ROI-First Delivery',
                desc: 'Every build is scoped around measurable time saved, fewer manual errors, and higher revenue.',
              },
              {
                icon: Users,
                title: 'Senior Full-Stack Team',
                desc: 'Next.js, Express.js, MongoDB Atlas, and native Android & iOS specialists.',
              },
              {
                icon: ShieldCheck,
                title: 'Security & Audit Ready',
                desc: 'RBAC permissions, Turnstile bot defense, rate-limiting, and immutable audit logs.',
              },
              {
                icon: Headphones,
                title: '24/7 Local & Global Support',
                desc: 'Instant WhatsApp support for Bangladesh & scheduled discovery calls worldwide.',
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-2xl border border-blue-500/20 bg-[#070d1c]/90 p-5 transition hover:border-sky-400/50"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/15 text-sky-400">
                  <Icon className="h-4 w-4" />
                </span>
                <h3 className="mt-4 text-sm font-bold text-white">{title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. "Ready To Get Started?" 3D Iridescent Wave CTA */}
      <section className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-blue-500/25 bg-[#04070f] p-8 sm:p-12">
          <img
            src="/images/cta-rings.jpg"
            alt="Ready to get started with Code Forest IT"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#04070f] via-[#04070f]/80 to-transparent" />
          <div className="relative max-w-lg">
            <h2 className="text-3xl font-extrabold text-white sm:text-5xl">
              Ready To Get Started?
            </h2>
            <p className="mt-3 text-sm text-slate-300 sm:text-base">
              Let’s discuss how we can automate your workflows, launch your SaaS, or deliver a
              fixed-tier software package.
            </p>
            <Link
              href="/contact"
              className="mt-6 inline-flex items-center gap-2 rounded-full border border-blue-400/40 bg-[#09142e]/90 px-6 py-2.5 text-sm font-semibold text-white shadow-[0_0_25px_rgba(37,99,235,0.3)] transition hover:border-sky-400 hover:bg-blue-600"
            >
              Start Your Project <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 8. Split "Get In Touch" Section */}
      <section className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div>
              <h2 className="text-3xl font-extrabold text-white sm:text-4xl">Get In Touch</h2>
              <p className="mt-2 text-sm text-slate-400">
                Ready to start your next project? Send us a message or reach us directly.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-blue-500/25 bg-[#080f22] text-sky-400">
                  <Mail className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-white">Email</p>
                  <p className="text-xs text-slate-400">
                    {settings?.contactEmail || 'hello@codeforestit.com'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-blue-500/25 bg-[#080f22] text-sky-400">
                  <MessageCircle className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-white">WhatsApp Direct</p>
                  <a
                    href={settings?.whatsappUrl || 'https://wa.me/8801700000000'}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-sky-400 hover:underline"
                  >
                    Chat with our BD & Global desk →
                  </a>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-blue-500/25 bg-[#080e1e] p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Clock className="h-4 w-4 text-sky-400" />
                <span>Business Hours</span>
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Saturday – Thursday: 10:00 AM – 8:00 PM (BST / GMT+6)
              </p>
              <p className="mt-1 text-xs text-sky-300">24/7 SLA Emergency Support for SaaS Clients</p>
            </div>
          </div>

          <div className="lg:col-span-7">
            <InquiryForm mode="service_quote" />
          </div>
        </div>
      </section>
    </main>
  );
}
