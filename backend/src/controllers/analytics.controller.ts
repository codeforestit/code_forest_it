import { NextFunction, Request, Response } from 'express';
import { analyticsService } from '../services/analytics.service';

export class AnalyticsController {
  async getKpis(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await analyticsService.getDashboardKpis();
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async getTraffic(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await analyticsService.getTrafficStats();
      res.status(200).json({
        success: true,
        degraded: result.degraded,
        data: result.data,
        ...(result.message ? { message: result.message } : {}),
      });
    } catch (err) {
      next(err);
    }
  }
}

export const analyticsController = new AnalyticsController();
