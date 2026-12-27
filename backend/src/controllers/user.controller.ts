import { NextFunction, Request, Response } from 'express';
import { userService } from '../services/user.service';
import { getClientIp } from '../utils/ip';

export class UserController {
  async list(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const users = await userService.listUsers();
      res.status(200).json({ success: true, data: users });
    } catch (err) {
      next(err);
    }
  }

  async invite(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await userService.inviteUser({
        name: req.body.name,
        email: req.body.email,
        avatarUrl: req.body.avatarUrl,
        role: req.body.role,
        actorId: req.user!.id,
        actorRole: req.user!.role,
        ip: getClientIp(req),
      });

      res.status(201).json({
        success: true,
        data: {
          id: result.id,
          name: result.name,
          email: result.email,
          avatarUrl: result.avatarUrl,
          role: result.role,
          status: result.status,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await userService.updateUser({
        targetUserId: String(req.params.id),
        name: req.body.name,
        email: req.body.email,
        avatarUrl: req.body.avatarUrl,
        role: req.body.role,
        status: req.body.status,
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

export const userController = new UserController();
