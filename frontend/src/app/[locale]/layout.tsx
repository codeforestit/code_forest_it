import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { FloatingWhatsApp } from '@/components/layout/FloatingWhatsApp';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { CurrencyCode, CurrencyProvider } from '@/context/CurrencyContext';
import { routing } from '@/i18n/routing';
import { publicApi, PublicSiteSettings } from '@/lib/api';

const FALLBACK_SETTINGS: PublicSiteSettings = {
  heroTitle: 'Software Built for Measurable Business ROI',
  heroSubtitle: '',
  whatsappUrl: 'https://wa.me/8801700000000',
  calendlyUrl: 'https://calendly.com/codeforestit/discovery',
  contactEmail: 'hello@codeforestit.com',
  socialLinks: {},
  defaultSeo: { metaTitle: '', metaDescription: '' },
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as 'en' | 'bn')) {
    notFound();
  }

  const typedLocale = locale as 'en' | 'bn';
  const messages = await getMessages();
  const cookieStore = await cookies();
  const rawCurrency = cookieStore.get('cf_currency')?.value;
  const initialCurrency: CurrencyCode = rawCurrency === 'USD' ? 'USD' : 'BDT';

  const settings = await publicApi
    .getSiteSettings(typedLocale)
    .then((res) => res.data ?? FALLBACK_SETTINGS)
    .catch(() => FALLBACK_SETTINGS);

  return (
    <NextIntlClientProvider messages={messages}>
      <CurrencyProvider initialCurrency={initialCurrency}>
        <div className="flex min-h-screen flex-col">
          <Navbar header={settings.header} />
          <div className="flex-1">{children}</div>
          <Footer settings={settings} />
          <FloatingWhatsApp whatsappUrl={settings.whatsappUrl} />
        </div>
      </CurrencyProvider>
    </NextIntlClientProvider>
  );
}
