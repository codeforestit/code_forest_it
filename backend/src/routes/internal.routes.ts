import { NextFunction, Request, Response, Router } from 'express';
import { env } from '../config/env';
import { notificationService } from '../services/notification.service';
import { AppError } from '../utils/AppError';

const router = Router();

router.post('/cron/email-outbox', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const providedSecret = req.header('x-cron-secret');
    if (!env.CRON_SECRET || providedSecret !== env.CRON_SECRET) {
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid or missing cron secret');
    }

    const result = await notificationService.processEmailOutbox(25);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

export const internalRoutes = router;
