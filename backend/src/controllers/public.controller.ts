import { NextFunction, Request, Response } from 'express';
import { CmsEntityType } from '../models/CmsItem';
import { publicService } from '../services/public.service';
import { getClientIp } from '../utils/ip';

export class PublicController {
  async getSiteSettings(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const locale = req.query.locale === 'bn' ? 'bn' : 'en';
      const data = await publicService.getSiteSettings(locale);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async listCms(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await publicService.listPublishedCms({
        entityType: req.query.entityType as CmsEntityType | undefined,
        locale: req.query.locale === 'bn' ? 'bn' : 'en',
        page: Number(req.query.page) || 1,
        limit: Number(req.query.limit) || 12,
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

  async getCmsBySlug(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const locale = req.query.locale === 'bn' ? 'bn' : 'en';
      const data = await publicService.getPublishedCmsBySlug(
        req.params.entityType as CmsEntityType,
        String(req.params.slug),
        locale,
      );

      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async getBookedSlots(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const slots = await publicService.getBookedSlots(String(req.query.date));
      res.status(200).json({ success: true, data: slots });
    } catch (err) {
      next(err);
    }
  }

  async submitLead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await publicService.submitLead({
        ...req.body,
        ip: getClientIp(req),
        userAgent: req.get('user-agent') || '',
      });

      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async recordEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await publicService.recordClickEvent(req.body);
      res.status(202).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
}

export const publicController = new PublicController();
