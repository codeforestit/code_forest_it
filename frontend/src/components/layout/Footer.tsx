import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { PublicSiteSettings } from '@/lib/api';

export async function Footer({ settings }: { settings: PublicSiteSettings }) {
  const t = await getTranslations('nav');

  const brandName = settings.header?.brandName || 'Code Forest IT';
  const logoBadge = settings.header?.logoBadge || 'CF';
  const logoUrl = settings.header?.logoUrl || '';
  const tagline =
    settings.footer?.tagline ||
    'ROI-First Software Development, Productized Packages & Multi-Platform SaaS across Web, Android, and iOS.';
  const copyrightText =
    settings.footer?.copyrightText ||
    `© ${new Date().getFullYear()} ${brandName}. All rights reserved.`;

  const companyLinks =
    settings.footer?.companyLinks && settings.footer.companyLinks.length > 0
      ? settings.footer.companyLinks
      : [
          { href: '/services', label: t('services') },
          { href: '/saas', label: t('saas') },
          { href: '/portfolio', label: t('portfolio') },
          { href: '/pricing', label: t('pricing') },
          { href: '/blog', label: t('blog') },
        ];

  const legalLinks =
    settings.footer?.legalLinks && settings.footer.legalLinks.length > 0
      ? settings.footer.legalLinks
      : [
          { href: '/support', label: t('support') },
          { href: '/legal/privacy-policy', label: 'Privacy Policy' },
          { href: '/legal/terms-of-service', label: 'Terms of Service' },
          { href: '/legal/refund-sla-policy', label: 'Refund & SLA Policy' },
        ];

  return (
    <footer className="relative overflow-hidden border-t border-blue-500/20 bg-gradient-to-b from-[#04070f] via-[#091b44] to-[#16419e] text-slate-300">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-[radial-gradient(ellipse_at_bottom,_rgba(56,189,248,0.28),_transparent_70%)]"
      />

      <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2.5 text-lg font-bold text-white">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={brandName}
                className="h-8 w-8 rounded-xl border border-blue-300/30 bg-[#091022] object-cover"
              />
            ) : (
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#3b82f6] to-[#38bdf8] text-xs font-black text-white shadow-[0_0_20px_rgba(56,189,248,0.4)]">
                {logoBadge}
              </span>
            )}
            <span>{brandName}</span>
          </div>
          <p className="mt-3 max-w-md text-sm text-slate-200/80">{tagline}</p>
          {settings.contactEmail && (
            <p className="mt-3 text-sm text-slate-200/80">
              Email:{' '}
              <a
                href={`mailto:${settings.contactEmail}`}
                className="font-semibold text-sky-300 hover:underline"
              >
                {settings.contactEmail}
              </a>
            </p>
          )}
          {(settings.socialLinks?.facebook ||
            settings.socialLinks?.linkedin ||
            settings.socialLinks?.github) && (
            <div className="mt-4 flex flex-wrap gap-2.5 text-xs">
              {settings.socialLinks.facebook && (
                <a
                  href={settings.socialLinks.facebook}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-white backdrop-blur hover:border-sky-300 hover:bg-white/20"
                >
                  Facebook
                </a>
              )}
              {settings.socialLinks.linkedin && (
                <a
                  href={settings.socialLinks.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-white backdrop-blur hover:border-sky-300 hover:bg-white/20"
                >
                  LinkedIn
                </a>
              )}
              {settings.socialLinks.github && (
                <a
                  href={settings.socialLinks.github}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-white backdrop-blur hover:border-sky-300 hover:bg-white/20"
                >
                  GitHub
                </a>
              )}
            </div>
          )}
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white">Company</h3>
          <ul className="mt-4 space-y-2 text-sm text-slate-200/80">
            {companyLinks.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="transition hover:text-white">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
            Legal & Support
          </h3>
          <ul className="mt-4 space-y-2 text-sm text-slate-200/80">
            {legalLinks.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="transition hover:text-white">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="relative border-t border-white/15 py-5 text-center text-xs text-slate-200/70">
        {copyrightText}
      </div>
    </footer>
  );
}
