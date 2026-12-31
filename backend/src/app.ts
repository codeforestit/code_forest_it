import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { getDbStatus } from './config/db';
import { requestIdMiddleware } from './middlewares/requestId';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import { v1Router } from './routes';

function buildAllowedOrigins(): Set<string> {
  const origins = new Set<string>();
  const addWithWwwVariants = (rawUrl: string) => {
    try {
      const parsed = new URL(rawUrl.trim());
      origins.add(parsed.origin);
      if (parsed.hostname.startsWith('www.')) {
        origins.add(`${parsed.protocol}//${parsed.hostname.slice(4)}${parsed.port ? `:${parsed.port}` : ''}`);
      } else if (parsed.hostname !== 'localhost' && !/^\d+\.\d+\.\d+\.\d+$/.test(parsed.hostname)) {
        origins.add(`${parsed.protocol}//www.${parsed.hostname}${parsed.port ? `:${parsed.port}` : ''}`);
      }
    } catch {
      // Ignore malformed origin entries
    }
  };

  addWithWwwVariants(env.FRONTEND_URL);
  if (env.CORS_ORIGINS) {
    for (const item of env.CORS_ORIGINS.split(',')) {
      if (item.trim()) addWithWwwVariants(item);
    }
  }
  return origins;
}

export function createApp() {
  const app = express();
  const allowedOrigins = buildAllowedOrigins();

  // Required for cPanel Apache/Nginx Phusion Passenger to expose real client IP
  app.set('trust proxy', 1);

  app.use(requestIdMiddleware);
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    }),
  );
  app.use(cookieParser());

  // Preserve rawBody for signed request verification if needed
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        (req as Request).rawBody = buf;
      },
    }),
  );

  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        db: getDbStatus(),
      },
    });
  });

  app.use('/api/v1', v1Router);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
