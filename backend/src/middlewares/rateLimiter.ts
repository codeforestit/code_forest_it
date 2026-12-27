import rateLimit, { Options } from 'express-rate-limit';
import { Request, Response } from 'express';

function createRateLimitHandler(message: string) {
  return (req: Request, res: Response): void => {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message,
        requestId: req.id || 'req_unknown',
      },
    });
  };
}

function buildLimiter(
  windowMs: number,
  max: number,
  message: string,
): ReturnType<typeof rateLimit> {
  const options: Partial<Options> = {
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: createRateLimitHandler(message),
  };
  return rateLimit(options);
}

/** 5 login attempts per 15 minutes per IP */
export const authLoginLimiter = buildLimiter(
  15 * 60 * 1000,
  5,
  'Too many login attempts. Please try again later.',
);

/** 10 public form submissions (leads/support) per 15 minutes per IP */
export const publicPostLimiter = buildLimiter(
  15 * 60 * 1000,
  10,
  'Too many submissions from this IP. Please try again later.',
);

/** 120 general public read/event requests per minute per IP */
export const publicGetLimiter = buildLimiter(
  60 * 1000,
  120,
  'Too many requests. Please slow down.',
);
