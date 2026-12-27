import { NextFunction, Request, Response } from 'express';
import { BlockedIp } from '../models/BlockedIp';
import { AppError } from '../utils/AppError';
import { getClientIp, ipMatchesRule } from '../utils/ip';

/**
 * Checks BlockedIp rules on `/api/v1/auth/*`, `/api/v1/admin/*`, and public POST routes.
 * Never blocks public GET pages to protect shared Bangladesh ISP NAT users.
 */
export async function ipBlockMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const clientIp = getClientIp(req);
    if (!clientIp) return next();

    const now = new Date();
    const activeRules = await BlockedIp.find({
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    })
      .select('cidrOrIp')
      .lean();

    const isBlocked = activeRules.some((rule) => ipMatchesRule(clientIp, rule.cidrOrIp));
    if (isBlocked) {
      return next(new AppError(403, 'IP_BLOCKED', 'Access denied from this IP address'));
    }

    next();
  } catch (err) {
    next(err);
  }
}
