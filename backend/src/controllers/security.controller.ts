import { NextFunction, Request, Response } from 'express';
import { securityService } from '../services/security.service';
import { getClientIp } from '../utils/ip';

export class SecurityController {
  async listEvents(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 20;
      const result = await securityService.listSecurityEvents(page, limit);
      res.status(200).json({ success: true, data: result.items, meta: result.meta });
    } catch (err) {
      next(err);
    }
  }

  async listSessions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 20;
      const result = await securityService.listActiveSessions(page, limit);
      res.status(200).json({ success: true, data: result.items, meta: result.meta });
    } catch (err) {
      next(err);
    }
  }

  async revokeSession(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await securityService.revokeSession({
        sessionId: String(req.params.id),
        actorId: req.user!.id,
        actorRole: req.user!.role,
        ip: getClientIp(req),
      });
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async listBlockedIps(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await securityService.listBlockedIps();
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async blockIp(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await securityService.blockIp({
        cidrOrIp: req.body.cidrOrIp,
        reason: req.body.reason,
        expiresAt: req.body.expiresAt,
        actorId: req.user!.id,
        actorRole: req.user!.role,
        actorIp: getClientIp(req),
      });
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async unblockIp(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await securityService.unblockIp({
        id: String(req.params.id),
        actorId: req.user!.id,
        actorRole: req.user!.role,
        ip: getClientIp(req),
      });
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async listAuditLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 20;
      const result = await securityService.listAuditLogs(page, limit);
      res.status(200).json({ success: true, data: result.items, meta: result.meta });
    } catch (err) {
      next(err);
    }
  }
}

export const securityController = new SecurityController();
