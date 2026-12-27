import { Document, Schema, Types, model } from 'mongoose';

export interface IBlockedIp extends Document {
  cidrOrIp: string;
  reason: string;
  expiresAt: Date | null;
  createdBy: Types.ObjectId;
  createdAt: Date;
}

const BlockedIpSchema = new Schema<IBlockedIp>(
  {
    cidrOrIp: { type: String, required: true, unique: true, trim: true },
    reason: { type: String, required: true, trim: true },
    expiresAt: { type: Date, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

BlockedIpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const BlockedIp = model<IBlockedIp>('BlockedIp', BlockedIpSchema);
