import { NextFunction, Request, Response } from 'express';
import { mediaService } from '../services/media.service';
import { AppError } from '../utils/AppError';
import { getClientIp } from '../utils/ip';

export class MediaController {
  async list(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const assets = await mediaService.listMedia();
      res.status(200).json({ success: true, data: assets });
    } catch (err) {
      next(err);
    }
  }

  async upload(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.file) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Image file is required under field "file"');
      }

      const data = await mediaService.uploadImage({
        file: req.file,
        altText: {
          en: typeof req.body?.altEn === 'string' ? req.body.altEn : '',
          bn: typeof req.body?.altBn === 'string' ? req.body.altBn : '',
        },
        actorId: req.user!.id,
        actorRole: req.user!.role,
        ip: getClientIp(req),
      });

      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await mediaService.deleteMedia({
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
}

export const mediaController = new MediaController();
