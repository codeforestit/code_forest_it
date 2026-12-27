import { z } from 'zod';
import { cmsEntityTypeEnum } from './cms.validator';

const phoneRegex = /^(?:(?:\+?88)?01[3-9]\d{8}|\+[1-9]\d{6,14})$/;

export const listPublicCmsQuerySchema = z.object({
  entityType: cmsEntityTypeEnum.optional(),
  locale: z.enum(['en', 'bn']).optional().default('en'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(12),
});

export const publicCmsSlugParamsSchema = z.object({
  entityType: cmsEntityTypeEnum,
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid slug format'),
});

export const publicCmsLocaleQuerySchema = z.object({
  locale: z.enum(['en', 'bn']).optional().default('en'),
});

export const bookedSlotsQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
});

export const submitPublicLeadSchema = z
  .object({
    type: z.enum(['service_quote', 'discovery_booking', 'support']),
    market: z.enum(['BD', 'Foreign']),
    name: z.string().min(2, 'Name is required').max(120).trim(),
    email: z.string().email('Invalid email format').trim().toLowerCase().optional().or(z.literal('')),
    phone: z
      .string()
      .trim()
      .regex(phoneRegex, 'Must be a valid BD (+8801...) or E.164 phone number')
      .optional()
      .or(z.literal('')),
    serviceType: z.string().max(120).trim().optional(),
    budgetRange: z.string().max(100).trim().optional(),
    timeline: z.string().max(100).trim().optional(),
    message: z.string().max(3000).trim().optional(),
    booking: z
      .object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Booking date must be YYYY-MM-DD'),
        slot: z.string().min(2).max(40).trim(),
        timezone: z.string().min(2).max(80).trim(),
        platform: z.enum(['Google Meet', 'Zoom', 'WhatsApp Call']),
      })
      .optional(),
    source: z.string().max(60).trim().optional(),
    locale: z.enum(['en', 'bn']).optional().default('en'),
    turnstileToken: z.string().min(1, 'Bot verification token is required'),
    website_hp: z.string().optional().default(''),
  })
  .refine((data) => Boolean((data.email && data.email.length > 0) || (data.phone && data.phone.length > 0)), {
    message: 'At least one contact method (email or phone) is required',
    path: ['email'],
  })
  .refine((data) => data.type !== 'discovery_booking' || Boolean(data.booking), {
    message: 'Booking date, time slot, and platform are required for discovery bookings',
    path: ['booking'],
  });

export const clickEventSchema = z.object({
  eventType: z.enum(['wa_click', 'saas_demo_click', 'cta_click']),
  targetId: z.string().min(1).max(150).trim(),
  locale: z.enum(['en', 'bn']).optional().default('en'),
});
