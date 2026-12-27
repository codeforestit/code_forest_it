import { NextFunction, Request, Response } from 'express';
import { webhookService } from '../services/webhook.service';
import { getClientIp } from '../utils/ip';

export class WebhookController {
  async calendly(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await webhookService.handleCalendlyWebhook({
        signatureHeader: req.header('calendly-webhook-signature'),
        rawBody: req.rawBody,
        body: req.body,
        ip: getClientIp(req),
        userAgent: req.get('user-agent') || '',
      });

      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
}

export const webhookController = new WebhookController();
