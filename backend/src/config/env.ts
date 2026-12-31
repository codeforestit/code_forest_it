import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { z } from 'zod';

if (process.env.NODE_ENV !== 'test') {
  const rootEnvPath = path.resolve(__dirname, '../../../.env');
  const backendEnvPath = path.resolve(__dirname, '../../.env');
  if (fs.existsSync(rootEnvPath)) {
    dotenv.config({ path: rootEnvPath });
  } else if (fs.existsSync(backendEnvPath)) {
    dotenv.config({ path: backendEnvPath });
  } else {
    dotenv.config();
  }
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.string().default('5000'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),

  JWT_ACCESS_SECRET: z.string().min(16, 'JWT_ACCESS_SECRET must be at least 16 characters'),
  JWT_REFRESH_SECRET: z.string().min(16, 'JWT_REFRESH_SECRET must be at least 16 characters'),
  COOKIE_DOMAIN: z.string().optional().default(''),

  FRONTEND_URL: z.string().url('FRONTEND_URL must be a valid URL'),
  CORS_ORIGINS: z.string().optional(),
  REVALIDATE_SECRET: z.string().min(8, 'REVALIDATE_SECRET is required'),
  CRON_SECRET: z.string().min(8).optional(),

  TURNSTILE_SECRET_KEY: z.string().min(1, 'TURNSTILE_SECRET_KEY is required'),

  // Media: Cloudinary URL or Cloudflare R2 keys
  CLOUDINARY_URL: z.string().optional(),
  R2_ACCOUNT_ID: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_BUCKET_NAME: z.string().optional(),

  // cPanel SMTP Email Configuration
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().optional().default(465),
  SMTP_SECURE: z.string().optional().default('true'),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  EMAIL_FROM: z.string().default('Code Forest IT <noreply@codeforestit.com>'),
  ADMIN_ALERT_EMAIL: z.string().email().optional(),
  TELEGRAM_BOT_TOKEN: z.string().optional(),
  TELEGRAM_CHAT_ID: z.string().optional(),
  ANALYTICS_API_URL: z.string().url().optional(),
  ANALYTICS_API_TOKEN: z.string().optional(),
}).superRefine((data, ctx) => {
  const hasCloudinary = Boolean(data.CLOUDINARY_URL && data.CLOUDINARY_URL.trim().length > 0);
  const hasR2 = Boolean(
    data.R2_ACCOUNT_ID &&
      data.R2_ACCESS_KEY_ID &&
      data.R2_SECRET_ACCESS_KEY &&
      data.R2_BUCKET_NAME,
  );

  if (!hasCloudinary && !hasR2) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Either CLOUDINARY_URL or all Cloudflare R2 keys (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME) must be provided.',
      path: ['CLOUDINARY_URL'],
    });
  }
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
