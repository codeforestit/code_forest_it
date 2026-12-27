import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';

export default function NotFoundPage() {
  const t = useTranslations('common');

  return (
    <main className="mx-auto flex max-w-2xl flex-col items-center justify-center px-6 py-28 text-center">
      <span className="rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-1 text-xs font-semibold text-sky-300">
        404
      </span>
      <h1 className="mt-4 text-3xl font-bold text-white">{t('notFoundTitle')}</h1>
      <p className="mt-3 text-slate-400">{t('notFoundDesc')}</p>
      <Link
        href="/"
        className="mt-6 rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-6 py-2.5 text-sm font-bold text-white shadow-[0_0_20px_rgba(59,130,246,0.35)] hover:brightness-110"
      >
        {t('backHome')}
      </Link>
    </main>
  );
}
