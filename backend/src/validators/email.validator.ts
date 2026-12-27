import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const sendCustomEmailSchema = z
  .object({
    leadIds: z.array(z.string().regex(objectIdRegex, 'Invalid lead ID')).optional().default([]),
    manualEmails: z
      .array(z.string().email('Invalid recipient email').trim().toLowerCase())
      .optional()
      .default([]),
    subject: z.string().min(2, 'Email subject is required').max(200).trim(),
    html: z.string().min(5, 'Custom HTML body is required').max(150_000),
  })
  .refine((data) => data.leadIds.length > 0 || data.manualEmails.length > 0, {
    message: 'Select at least one CRM client or enter at least one recipient email.',
  });

export const listEmailsQuerySchema = z.object({
  status: z.enum(['pending', 'sent', 'failed']).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(25),
});
