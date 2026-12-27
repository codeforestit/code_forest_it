import { NextFunction, Request, Response } from 'express';
import { authService } from '../services/auth.service';
import { AppError } from '../utils/AppError';
import { getClientIp } from '../utils/ip';
import { clearAuthCookies, REFRESH_COOKIE_NAME, setAuthCookies } from '../utils/tokens';

export class AuthController {
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.login({
        email: req.body.email,
        password: req.body.password,
        ip: getClientIp(req),
        userAgent: req.get('user-agent') || '',
      });

      setAuthCookies(res, result.accessToken, result.refreshToken);

      res.status(200).json({
        success: true,
        data: { user: result.user },
      });
    } catch (err) {
      next(err);
    }
  }

  async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
      if (!rawRefreshToken) {
        throw new AppError(401, 'UNAUTHORIZED', 'Refresh token missing');
      }

      const tokens = await authService.refresh({
        rawRefreshToken,
        ip: getClientIp(req),
        userAgent: req.get('user-agent') || '',
      });

      setAuthCookies(res, tokens.accessToken, tokens.refreshToken);

      res.status(200).json({
        success: true,
        data: { refreshed: true },
      });
    } catch (err) {
      next(err);
    }
  }

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
      await authService.logout(rawRefreshToken);
      clearAuthCookies(res);

      res.status(200).json({
        success: true,
        data: { loggedOut: true },
      });
    } catch (err) {
      next(err);
    }
  }

  async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await authService.me(req.user!.id);
      res.status(200).json({
        success: true,
        data: { user },
      });
    } catch (err) {
      next(err);
    }
  }

  async acceptInvite(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await authService.acceptInvite({
        token: req.body.token,
        password: req.body.password,
        ip: getClientIp(req),
      });

      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await authService.forgotPassword(req.body.email);
      res.status(200).json({
        success: true,
        data: { message: 'If an active account exists, a reset link has been sent.' },
      });
    } catch (err) {
      next(err);
    }
  }

  async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await authService.resetPassword({
        token: req.body.token,
        password: req.body.password,
        ip: getClientIp(req),
      });

      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
}

export const authController = new AuthController();
