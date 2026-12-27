import { Document, Schema, model } from 'mongoose';

export type SecurityEventType =
  | 'failed_login'
  | 'bot_rejected'
  | 'invalid_webhook_sig'
  | 'rate_limited';

export interface ISecurityEvent extends Document {
  eventType: SecurityEventType;
  ip: string;
  userAgent?: string;
  emailAttempted?: string;
  details?: string;
  createdAt: Date;
}

const SecurityEventSchema = new Schema<ISecurityEvent>(
  {
    eventType: {
      type: String,
      required: true,
      enum: ['failed_login', 'bot_rejected', 'invalid_webhook_sig', 'rate_limited'],
    },
    ip: { type: String, required: true, trim: true },
    userAgent: { type: String, default: '' },
    emailAttempted: { type: String, lowercase: true, trim: true },
    details: { type: String, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

SecurityEventSchema.index({ ip: 1, createdAt: -1 });

export const SecurityEvent = model<ISecurityEvent>('SecurityEvent', SecurityEventSchema);
