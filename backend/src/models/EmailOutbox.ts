import { Document, Schema, Types, model } from 'mongoose';

export type EmailOutboxStatus = 'pending' | 'sent' | 'failed';

export interface IEmailOutbox extends Document {
  to: string;
  subject: string;
  html: string;
  status: EmailOutboxStatus;
  attempts: number;
  lastError?: string;
  relatedLeadId?: Types.ObjectId;
  nextRetryAt: Date;
  createdAt: Date;
}

const EmailOutboxSchema = new Schema<IEmailOutbox>(
  {
    to: { type: String, required: true, trim: true, lowercase: true },
    subject: { type: String, required: true, trim: true },
    html: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'sent', 'failed'],
      default: 'pending',
    },
    attempts: { type: Number, default: 0, min: 0 },
    lastError: { type: String, default: '' },
    relatedLeadId: { type: Schema.Types.ObjectId, ref: 'Lead' },
    nextRetryAt: { type: Date, default: Date.now },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

EmailOutboxSchema.index({ status: 1, nextRetryAt: 1 });

export const EmailOutbox = model<IEmailOutbox>('EmailOutbox', EmailOutboxSchema);
