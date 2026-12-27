import { z } from 'zod';

const bilingualRequiredSchema = z.object({
  en: z.string().min(1, 'English text is required').trim(),
  bn: z.string().trim().optional().default(''),
});

const bilingualOptionalSchema = z.object({
  en: z.string().trim().optional().default(''),
  bn: z.string().trim().optional().default(''),
});

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const cmsEntityTypeEnum = z.enum([
  'service',
  'package',
  'saas_product',
  'case_study',
  'pricing_tier',
  'blog_post',
  'testimonial',
  'faq',
  'legal_page',
]);

export const createCmsItemSchema = z.object({
  entityType: cmsEntityTypeEnum,
  slug: z.string().regex(slugRegex, 'Slug must be lowercase alphanumeric with hyphens'),
  status: z.enum(['draft', 'published', 'hidden']).optional().default('draft'),
  title: bilingualRequiredSchema,
  summary: bilingualOptionalSchema.optional(),
  body: bilingualOptionalSchema.optional(),
  pricing: z
    .object({
      bdt: z.number().min(0).optional(),
      usd: z.number().min(0).optional(),
      billingCycle: z.enum(['one_time', 'monthly', 'yearly']).nullable().optional(),
      isStartingFrom: z.boolean().optional(),
    })
    .optional(),
  saasMeta: z
    .object({
      prototypeUrl: z.string().url().optional().or(z.literal('')),
      androidPreviewUrl: z.string().url().optional().or(z.literal('')),
      iosPreviewUrl: z.string().url().optional().or(z.literal('')),
      webPreviewUrl: z.string().url().optional().or(z.literal('')),
    })
    .optional(),
  roiMetrics: z
    .array(
      z.object({
        label: bilingualOptionalSchema,
        value: z.string().trim(),
      }),
    )
    .optional(),
  coverImageId: z.string().regex(objectIdRegex).nullable().optional(),
  galleryImageIds: z.array(z.string().regex(objectIdRegex)).optional(),
  seo: z
    .object({
      metaTitle: bilingualOptionalSchema.optional(),
      metaDescription: bilingualOptionalSchema.optional(),
    })
    .optional(),
  sortOrder: z.number().int().optional(),
});

export const updateCmsItemSchema = createCmsItemSchema
  .omit({ entityType: true })
  .partial()
  .extend({
    version: z.number().int().min(1, 'version is required for optimistic locking'),
  });

export const listAdminCmsQuerySchema = z.object({
  entityType: cmsEntityTypeEnum.optional(),
  status: z.enum(['draft', 'published', 'hidden']).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

const navLinkSchema = z.object({
  label: bilingualOptionalSchema,
  href: z.string().trim().min(1),
  visible: z.boolean().optional().default(true),
});

export const updateSiteSettingsSchema = z.object({
  heroTitle: bilingualOptionalSchema.optional(),
  heroSubtitle: bilingualOptionalSchema.optional(),
  whatsappUrl: z.string().trim().optional(),
  calendlyUrl: z.string().trim().optional(),
  contactEmail: z.string().email().trim().optional().or(z.literal('')),
  socialLinks: z
    .object({
      facebook: z.string().trim().optional(),
      linkedin: z.string().trim().optional(),
      github: z.string().trim().optional(),
    })
    .optional(),
  defaultSeo: z
    .object({
      metaTitle: bilingualOptionalSchema.optional(),
      metaDescription: bilingualOptionalSchema.optional(),
    })
    .optional(),
  header: z
    .object({
      brandName: z.string().trim().optional(),
      logoBadge: z.string().trim().optional(),
      logoUrl: z.string().trim().optional(),
      navLinks: z.array(navLinkSchema).optional(),
      ctaLabel: bilingualOptionalSchema.optional(),
      ctaHref: z.string().trim().optional(),
    })
    .optional(),
  footer: z
    .object({
      tagline: bilingualOptionalSchema.optional(),
      copyrightText: bilingualOptionalSchema.optional(),
      companyLinks: z.array(navLinkSchema).optional(),
      legalLinks: z.array(navLinkSchema).optional(),
    })
    .optional(),
});
