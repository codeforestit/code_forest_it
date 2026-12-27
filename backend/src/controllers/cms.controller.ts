import { NextFunction, Request, Response } from 'express';
import { CmsEntityType, CmsStatus } from '../models/CmsItem';
import { cmsService } from '../services/cms.service';
import { getClientIp } from '../utils/ip';

export class CmsController {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { entityType, status, page, limit } = req.query as {
        entityType?: CmsEntityType;
        status?: CmsStatus;
        page?: number;
        limit?: number;
      };

      const result = await cmsService.listAdminItems({
        entityType,
        status,
        page: Number(page) || 1,
        limit: Number(limit) || 20,
      });

      res.status(200).json({
        success: true,
        data: result.items,
        meta: result.meta,
      });
    } catch (err) {
      next(err);
    }
  }

  async preview(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const item = await cmsService.getPreviewById(String(req.params.id));
      res.status(200).json({ success: true, data: item });
    } catch (err) {
      next(err);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await cmsService.createItem({
        payload: req.body,
        actorId: req.user!.id,
        actorRole: req.user!.role,
        ip: getClientIp(req),
      });

      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await cmsService.updateItem({
        id: String(req.params.id),
        payload: req.body,
        actorId: req.user!.id,
        actorRole: req.user!.role,
        ip: getClientIp(req),
      });

      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await cmsService.deleteItem({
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

  async updateSiteSettings(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await cmsService.updateSiteSettings({
        payload: req.body,
        actorId: req.user!.id,
        actorRole: req.user!.role,
        ip: getClientIp(req),
      });

      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
}

export const cmsController = new CmsController();
