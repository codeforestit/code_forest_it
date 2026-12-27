import { z } from 'zod';

const avatarUrlSchema = z.string().trim().url('Must be a valid image URL').or(z.literal('')).nullable().optional();

export const inviteUserSchema = z.object({
  name: z.string().min(2, 'Name is required').max(100).trim(),
  email: z.string().email('Valid email is required').trim().toLowerCase(),
  role: z.enum(['super_admin', 'manager', 'content_editor', 'sales_rep']),
  avatarUrl: avatarUrlSchema,
});

export const updateUserSchema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters').max(100).trim().optional(),
    email: z.string().email('Valid email is required').trim().toLowerCase().optional(),
    avatarUrl: avatarUrlSchema,
    role: z.enum(['super_admin', 'manager', 'content_editor', 'sales_rep']).optional(),
    status: z.enum(['invited', 'active', 'suspended']).optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.email !== undefined ||
      data.avatarUrl !== undefined ||
      data.role !== undefined ||
      data.status !== undefined,
    {
      message: 'At least one field must be provided to update',
    },
  );

export const objectIdParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format'),
});
