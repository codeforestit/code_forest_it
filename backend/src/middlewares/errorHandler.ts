import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { AppError, ErrorCode, ErrorDetail } from '../utils/AppError';

interface MongoDuplicateError extends Error {
  code?: number;
  keyPattern?: Record<string, unknown>;
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(404, 'NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found`));
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const requestId = req.id || 'req_unknown';

  let statusCode = 500;
  let code: ErrorCode = 'INTERNAL_SERVER_ERROR';
  let message = 'An unexpected error occurred';
  let details: ErrorDetail[] | undefined;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
    details = err.details;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Invalid input data';
    details = err.errors.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
  } else if (err instanceof Error && err.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = err.message || 'Database validation failed';
  } else if (err instanceof Error && err.name === 'CastError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Invalid identifier format';
  } else if ((err as MongoDuplicateError)?.code === 11000) {
    const keyPattern = (err as MongoDuplicateError).keyPattern ?? {};
    statusCode = 409;
    if ('email' in keyPattern) {
      code = 'DUPLICATE_EMAIL';
      message = 'Email already exists';
    } else if ('slug' in keyPattern) {
      code = 'DUPLICATE_SLUG';
      message = 'Slug already exists for this entity type';
    } else {
      code = 'VALIDATION_ERROR';
      message = 'Duplicate value violates unique constraint';
    }
  } else if (err instanceof Error) {
    if (env.NODE_ENV !== 'production') {
      message = err.message;
    }
  }

  if (statusCode >= 500) {
    console.error(`[${requestId}]`, err);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(details && details.length > 0 ? { details } : {}),
      requestId,
      ...(env.NODE_ENV !== 'production' && err instanceof Error && statusCode >= 500
        ? { stack: err.stack }
        : {}),
    },
  });
}
