import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { getDbStatus } from './config/db';
import { requestIdMiddleware } from './middlewares/requestId';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import { v1Router } from './routes';

export function createApp() {
  const app = express();

  // Required for cPanel Apache/Nginx Phusion Passenger to expose real client IP
  app.set('trust proxy', 1);

  app.use(requestIdMiddleware);
  app.use(helmet());
  app.use(
    cors({
      origin: env.FRONTEND_URL,
      credentials: true,
    }),
  );
  app.use(cookieParser());

  // Preserve rawBody for Calendly webhook HMAC signature verification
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
