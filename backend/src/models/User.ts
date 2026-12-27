import { Document, Schema, model } from 'mongoose';

export type UserRole = 'super_admin' | 'manager' | 'content_editor' | 'sales_rep';
export type UserStatus = 'invited' | 'active' | 'suspended';

export interface IUser extends Document {
  name: string;
  email: string;
  avatarUrl: string | null;
  passwordHash: string | null;
  role: UserRole;
  status: UserStatus;
  inviteTokenHash: string | null;
  inviteExpiresAt: Date | null;
  resetTokenHash: string | null;
  resetExpiresAt: Date | null;
  failedLoginCount: number;
  lockedUntil: Date | null;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    avatarUrl: { type: String, default: null, trim: true },
    passwordHash: { type: String, default: null },
    role: {
      type: String,
      required: true,
      enum: ['super_admin', 'manager', 'content_editor', 'sales_rep'],
    },
    status: {
      type: String,
      enum: ['invited', 'active', 'suspended'],
      default: 'invited',
    },
    inviteTokenHash: { type: String, default: null },
    inviteExpiresAt: { type: Date, default: null },
    resetTokenHash: { type: String, default: null },
    resetExpiresAt: { type: Date, default: null },
    failedLoginCount: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const User = model<IUser>('User', UserSchema);
