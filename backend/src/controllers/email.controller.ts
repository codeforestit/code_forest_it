import { NextFunction, Request, Response } from 'express';
import { emailService } from '../services/email.service';
import { getClientIp } from '../utils/ip';

export class EmailController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const query = req.query as unknown as {
        status?: string;
        page: number;
        limit: number;
      };
      const result = await emailService.listHistory(query);
      res.status(200).json({ success: true, data: result.items, meta: result.meta });
    } catch (err) {
      next(err);
    }
  }

  async send(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await emailService.sendCustomEmails({
        leadIds: req.body.leadIds || [],
        manualEmails: req.body.manualEmails || [],
        subject: req.body.subject,
        html: req.body.html,
        actorId: req.user!.id,
        actorRole: req.user!.role,
        ip: getClientIp(req),
      });
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async retry(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await emailService.retryEmail(String(req.params.id));
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
}

export const emailController = new EmailController();
