'use client';

import { useCurrency } from '@/context/CurrencyContext';

export function PriceTag({
  pricing,
  startingFromLabel = 'Starting from',
}: {
  pricing?: {
    bdt?: number;
    usd?: number;
    billingCycle?: 'one_time' | 'monthly' | 'yearly' | null;
    isStartingFrom?: boolean;
  } | null;
  startingFromLabel?: string;
  dark?: boolean;
}) {
  const { formatPrice } = useCurrency();
  const formatted = formatPrice(pricing);

  if (!formatted) return null;

  const cycleSuffix =
    pricing?.billingCycle === 'monthly'
      ? '/mo'
      : pricing?.billingCycle === 'yearly'
        ? '/yr'
        : '';

  return (
    <div className="inline-flex items-baseline gap-1.5">
      {pricing?.isStartingFrom && (
        <span className="text-xs font-medium text-zinc-400">{startingFromLabel}</span>
      )}
      <span className="text-xl font-bold text-sky-400">{formatted}</span>
      {cycleSuffix && <span className="text-xs text-zinc-400">{cycleSuffix}</span>}
    </div>
  );
}
