import { randomUUID } from 'crypto';
import { NextFunction, Request, Response } from 'express';

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incomingId = req.header('x-request-id');
  const id = incomingId && incomingId.trim().length > 0 ? incomingId.trim() : `req_${randomUUID()}`;
  req.id = id;
  res.setHeader('X-Request-Id', id);
  next();
}
