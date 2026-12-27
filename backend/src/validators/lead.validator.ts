import { z } from 'zod';

const phoneRegex = /^(?:(?:\+?88)?01[3-9]\d{8}|\+[1-9]\d{6,14})$/;
const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const listLeadsQuerySchema = z.object({
  market: z.enum(['BD', 'Foreign']).optional(),
  pipelineStatus: z
    .enum(['new', 'contacted', 'proposal_sent', 'won', 'lost', 'open', 'in_progress', 'resolved'])
    .optional(),
  type: z
    .enum(['service_quote', 'discovery_booking', 'calendly_booking', 'support', 'whatsapp_manual'])
    .optional(),
  search: z.string().max(100).trim().optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const createManualLeadSchema = z
  .object({
    market: z.enum(['BD', 'Foreign']).default('BD'),
    name: z.string().min(2, 'Name is required').max(120).trim(),
    email: z.string().email('Invalid email').trim().toLowerCase().optional().or(z.literal('')),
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
    locale: z.enum(['en', 'bn']).optional().default('bn'),
  })
  .refine((data) => Boolean((data.email && data.email.length > 0) || (data.phone && data.phone.length > 0)), {
    message: 'At least one contact method (email or phone) is required',
    path: ['email'],
  });

export const updateLeadSchema = z
  .object({
    pipelineStatus: z
      .enum(['new', 'contacted', 'proposal_sent', 'won', 'lost', 'open', 'in_progress', 'resolved'])
      .optional(),
    assignedTo: z.string().regex(objectIdRegex, 'Invalid user ID').nullable().optional(),
  })
  .refine((data) => data.pipelineStatus !== undefined || data.assignedTo !== undefined, {
    message: 'At least one field (pipelineStatus or assignedTo) must be provided',
  });

export const addLeadNoteSchema = z.object({
  text: z.string().min(1, 'Note text is required').max(2000).trim(),
});
