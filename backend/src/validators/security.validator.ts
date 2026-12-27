import { z } from 'zod';
import { isValidIpOrCidr } from '../utils/ip';

export const blockIpSchema = z.object({
  cidrOrIp: z
    .string()
    .trim()
    .refine(isValidIpOrCidr, 'Must be a valid IPv4, IPv6, or CIDR address'),
  reason: z.string().min(3, 'Reason is required').max(300).trim(),
  expiresAt: z.string().datetime().nullable().optional(),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});
