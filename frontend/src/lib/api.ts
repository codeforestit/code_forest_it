export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  degraded?: boolean;
  message?: string;
  meta?: {
    page: number;
    limit: number;
    total: number;
  };
  error?: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
    requestId?: string;
  };
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: ApiErrorDetail[];

  constructor(status: number, code: string, message: string, details?: ApiErrorDetail[]) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (typeof window !== 'undefined') {
    return configured || '/api/v1';
  }
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured;
  }
  const relativePath = configured && configured.startsWith('/') ? configured : '/api/v1';
  if (process.env.INTERNAL_API_ORIGIN) {
    return `${process.env.INTERNAL_API_ORIGIN}${relativePath}`;
  }
  if (process.env.PORT && /^\d+$/.test(process.env.PORT)) {
    return `http://127.0.0.1:${process.env.PORT}${relativePath}`;
  }
  const siteBase = (process.env.NEXT_PUBLIC_SITE_URL || process.env.FRONTEND_URL || 'http://127.0.0.1:3000').replace(
    /\/$/,
    '',
  );
  return `${siteBase}${relativePath}`;
}

export const API_BASE_URL = getApiBaseUrl();

export interface PublicNavLink {
  label: string;
  href: string;
  visible?: boolean;
}

export interface PublicSiteSettings {
  heroTitle: string;
  heroSubtitle: string;
  whatsappUrl: string;
  contactEmail: string;
  turnstileSiteKey?: string;
  socialLinks: {
    facebook?: string;
    linkedin?: string;
    github?: string;
  };
  defaultSeo: {
    metaTitle: string;
    metaDescription: string;
  };
  header?: {
    brandName?: string;
    logoBadge?: string;
    logoUrl?: string;
    navLinks?: PublicNavLink[];
    ctaLabel?: string;
    ctaHref?: string;
  };
  footer?: {
    tagline?: string;
    copyrightText?: string;
    companyLinks?: PublicNavLink[];
    legalLinks?: PublicNavLink[];
  };
}

export interface PublicCmsItem {
  id: string;
  entityType: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
  pricing?: {
    bdt?: number;
    usd?: number;
    billingCycle?: 'one_time' | 'monthly' | 'yearly' | null;
    isStartingFrom?: boolean;
  } | null;
  saasMeta?: {
    prototypeUrl?: string;
    androidPreviewUrl?: string;
    iosPreviewUrl?: string;
    webPreviewUrl?: string;
  } | null;
  roiMetrics?: Array<{ label: string; value: string }>;
  coverImage?: { url: string; altText?: { en?: string; bn?: string } } | null;
  galleryImages?: Array<{ url: string; altText?: { en?: string; bn?: string } }>;
  seo?: { metaTitle: string; metaDescription: string };
  publishedAt?: string | null;
}

async function request<T>(
  path: string,
  options: RequestInit & { next?: { revalidate?: number; tags?: string[] } } = {},
  isAdmin = false,
): Promise<ApiEnvelope<T>> {
  const url = `${getApiBaseUrl()}${path}`;
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

  const res = await fetch(url, {
    ...options,
    ...(isAdmin ? { credentials: 'include' as const } : {}),
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options.headers || {}),
    },
  });

  const json = (await res.json().catch(() => ({
    success: false,
    error: { code: 'INTERNAL_SERVER_ERROR', message: 'Invalid JSON response' },
  }))) as ApiEnvelope<T>;

  if (!res.ok || !json.success) {
    throw new ApiClientError(
      res.status,
      json.error?.code || 'INTERNAL_SERVER_ERROR',
      json.error?.message || `Request failed with status ${res.status}`,
      json.error?.details,
    );
  }

  return json;
}

export const publicApi = {
  getSiteSettings(locale: 'en' | 'bn') {
    return request<PublicSiteSettings>(`/public/site-settings?locale=${locale}`, {
      next: { revalidate: 300, tags: ['cms'] },
    });
  },
  listCms(params: { entityType?: string; locale: 'en' | 'bn'; page?: number; limit?: number }) {
    const qs = new URLSearchParams({
      locale: params.locale,
      page: String(params.page || 1),
      limit: String(params.limit || 12),
      ...(params.entityType ? { entityType: params.entityType } : {}),
    });
    return request<PublicCmsItem[]>(`/public/cms?${qs.toString()}`, {
      next: { revalidate: 300, tags: ['cms'] },
    });
  },
  getCmsBySlug(entityType: string, slug: string, locale: 'en' | 'bn') {
    return request<PublicCmsItem>(`/public/cms/${entityType}/${slug}?locale=${locale}`, {
      next: { revalidate: 300, tags: ['cms'] },
    });
  },
  getBookedSlots(date: string) {
    return request<string[]>(`/public/bookings/slots?date=${encodeURIComponent(date)}`, {
      cache: 'no-store',
    });
  },
  submitLead(payload: Record<string, unknown>) {
    return request<{ referenceId: string; message: string }>('/public/leads', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  recordClickEvent(payload: {
    eventType: 'wa_click' | 'saas_demo_click' | 'cta_click';
    targetId: string;
    locale: 'en' | 'bn';
  }) {
    return request<{ recorded: boolean }>('/public/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

export const adminApi = {
  get<T>(path: string) {
    return request<T>(path, { method: 'GET', cache: 'no-store' }, true);
  },
  post<T>(path: string, body?: unknown) {
    return request<T>(
      path,
      {
        method: 'POST',
        body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
      },
      true,
    );
  },
  patch<T>(path: string, body: unknown) {
    return request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }, true);
  },
  put<T>(path: string, body: unknown) {
    return request<T>(path, { method: 'PUT', body: JSON.stringify(body) }, true);
  },
  del<T>(path: string) {
    return request<T>(path, { method: 'DELETE' }, true);
  },
};
