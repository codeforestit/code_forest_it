export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'INVALID_FILE_TYPE'
  | 'FILE_TOO_LARGE'
  | 'SELF_IP_BLOCK_FORBIDDEN'
  | 'UNAUTHORIZED'
  | 'INVALID_WEBHOOK_SIGNATURE'
  | 'FORBIDDEN'
  | 'IP_BLOCKED'
  | 'BOT_VERIFICATION_FAILED'
  | 'NOT_FOUND'
  | 'DUPLICATE_SLUG'
  | 'DUPLICATE_EMAIL'
  | 'VERSION_CONFLICT'
  | 'LAST_SUPER_ADMIN_GUARD'
  | 'ACCOUNT_LOCKED'
  | 'RATE_LIMITED'
  | 'INTERNAL_SERVER_ERROR';

export interface ErrorDetail {
  field?: string;
  message: string;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly details?: ErrorDetail[];
  public readonly isOperational: boolean;

  constructor(
    statusCode: number,
    code: ErrorCode,
    message: string,
    details?: ErrorDetail[],
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}
