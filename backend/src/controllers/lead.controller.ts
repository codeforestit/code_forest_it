import { NextFunction, Request, Response } from 'express';
import { LeadMarket, LeadType, PipelineStatus } from '../models/Lead';
import { leadService } from '../services/lead.service';
import { getClientIp } from '../utils/ip';

export class LeadController {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await leadService.listLeads({
        market: req.query.market as LeadMarket | undefined,
        pipelineStatus: req.query.pipelineStatus as PipelineStatus | undefined,
        type: req.query.type as LeadType | undefined,
        search: req.query.search as string | undefined,
        page: Number(req.query.page) || 1,
        limit: Number(req.query.limit) || 20,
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

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await leadService.getLeadById(String(req.params.id));
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async createManual(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await leadService.createManualLead({
        ...req.body,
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
      const data = await leadService.updateLead({
        id: String(req.params.id),
        pipelineStatus: req.body.pipelineStatus,
        assignedTo: req.body.assignedTo,
        actorId: req.user!.id,
        actorRole: req.user!.role,
        ip: getClientIp(req),
      });

      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async addNote(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await leadService.addNote({
        id: String(req.params.id),
        text: req.body.text,
        actorId: req.user!.id,
        actorRole: req.user!.role,
        ip: getClientIp(req),
      });

      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
}

export const leadController = new LeadController();
