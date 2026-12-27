'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';

export type CurrencyCode = 'BDT' | 'USD';

interface CurrencyContextValue {
  currency: CurrencyCode;
  setCurrency: (next: CurrencyCode) => void;
  formatPrice: (pricing?: { bdt?: number; usd?: number } | null) => string;
}

const CurrencyContext = createContext<CurrencyContextValue | undefined>(undefined);

export function CurrencyProvider({
  initialCurrency = 'BDT',
  children,
}: {
  initialCurrency?: CurrencyCode;
  children: React.ReactNode;
}) {
  const [currency, setCurrencyState] = useState<CurrencyCode>(initialCurrency);

  const setCurrency = useCallback((next: CurrencyCode) => {
    setCurrencyState(next);
    document.cookie = `cf_currency=${next}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
  }, []);

  const formatPrice = useCallback(
    (pricing?: { bdt?: number; usd?: number } | null) => {
      if (!pricing) return '';
      if (currency === 'BDT' && typeof pricing.bdt === 'number') {
        return `৳${pricing.bdt.toLocaleString('en-US')}`;
      }
      if (currency === 'USD' && typeof pricing.usd === 'number') {
        return `$${pricing.usd.toLocaleString('en-US')}`;
      }
      if (typeof pricing.bdt === 'number') return `৳${pricing.bdt.toLocaleString('en-US')}`;
      if (typeof pricing.usd === 'number') return `$${pricing.usd.toLocaleString('en-US')}`;
      return '';
    },
    [currency],
  );

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, formatPrice }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error('useCurrency must be used within CurrencyProvider');
  }
  return ctx;
}
