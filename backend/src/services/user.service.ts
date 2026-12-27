import mongoose from 'mongoose';
import { AuditLog } from '../models/AuditLog';
import { Session } from '../models/Session';
import { User, UserRole, UserStatus } from '../models/User';
import { AppError } from '../utils/AppError';
import { generateOpaqueToken, hashToken } from '../utils/tokens';

const INVITE_TTL_MS = 48 * 60 * 60 * 1000;

export class UserService {
  async listUsers() {
    const users = await User.find()
      .select('name email avatarUrl role status lastLoginAt createdAt')
      .sort({ createdAt: -1 })
      .lean();

    return users.map((u) => ({
      id: u._id.toString(),
      name: u.name,
      email: u.email,
      avatarUrl: u.avatarUrl || null,
      role: u.role,
      status: u.status,
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt,
    }));
  }

  async inviteUser(params: {
    name: string;
    email: string;
    avatarUrl?: string | null;
    role: UserRole;
    actorId: string;
    actorRole: string;
    ip: string;
  }) {
    const rawInviteToken = generateOpaqueToken();
    const dbSession = await mongoose.startSession();
    let createdUserId = '';

    try {
      await dbSession.withTransaction(async () => {
        const existing = await User.findOne({ email: params.email }).session(dbSession);
        if (existing) {
          throw new AppError(409, 'DUPLICATE_EMAIL', 'A user with this email already exists');
        }

        const [created] = await User.create(
          [
            {
              name: params.name,
              email: params.email,
              avatarUrl: params.avatarUrl || null,
              role: params.role,
              status: 'invited',
              inviteTokenHash: hashToken(rawInviteToken),
              inviteExpiresAt: new Date(Date.now() + INVITE_TTL_MS),
            },
          ],
          { session: dbSession },
        );

        createdUserId = created._id.toString();

        await AuditLog.create(
          [
            {
              actorId: new mongoose.Types.ObjectId(params.actorId),
              role: params.actorRole,
              action: 'INVITE_USER',
              entityType: 'User',
              entityId: createdUserId,
              diffSummary: `Invited ${params.email} as ${params.role}`,
              ip: params.ip,
            },
          ],
          { session: dbSession },
        );
      });
    } finally {
      await dbSession.endSession();
    }

    return {
      id: createdUserId,
      name: params.name,
      email: params.email,
      avatarUrl: params.avatarUrl || null,
      role: params.role,
      status: 'invited' as const,
      inviteToken: rawInviteToken,
    };
  }

  async updateUser(params: {
    targetUserId: string;
    name?: string;
    email?: string;
    avatarUrl?: string | null;
    role?: UserRole;
    status?: UserStatus;
    actorId: string;
    actorRole: string;
    ip: string;
  }) {
    const dbSession = await mongoose.startSession();
    let updatedPayload: {
      id: string;
      name: string;
      email: string;
      avatarUrl: string | null;
      role: UserRole;
      status: UserStatus;
    } | null = null;

    try {
      await dbSession.withTransaction(async () => {
        const target = await User.findById(params.targetUserId).session(dbSession);
        if (!target) {
          throw new AppError(404, 'NOT_FOUND', 'User not found');
        }

        if (params.email && params.email !== target.email) {
          const emailTaken = await User.findOne({
            email: params.email,
            _id: { $ne: target._id },
          }).session(dbSession);
          if (emailTaken) {
            throw new AppError(409, 'DUPLICATE_EMAIL', 'A user with this email already exists');
          }
        }

        const isDemotingSuperAdmin =
          target.role === 'super_admin' &&
          params.role !== undefined &&
          params.role !== 'super_admin';
        const isSuspendingSuperAdmin =
          target.role === 'super_admin' &&
          target.status === 'active' &&
          params.status !== undefined &&
          params.status !== 'active';

        if (isDemotingSuperAdmin || isSuspendingSuperAdmin) {
          const activeSuperAdminCount = await User.countDocuments({
            role: 'super_admin',
            status: 'active',
          }).session(dbSession);

          if (activeSuperAdminCount <= 1) {
            throw new AppError(
              409,
              'LAST_SUPER_ADMIN_GUARD',
              'Cannot demote or suspend the last active super_admin',
            );
          }
        }

        const changes: string[] = [];
        if (params.name && params.name !== target.name) {
          changes.push(`name: ${target.name} -> ${params.name}`);
          target.name = params.name;
        }
        if (params.email && params.email !== target.email) {
          changes.push(`email: ${target.email} -> ${params.email}`);
          target.email = params.email;
        }
        if (params.avatarUrl !== undefined) {
          target.avatarUrl = params.avatarUrl || null;
          changes.push('avatarUrl updated');
        }
        if (params.role && params.role !== target.role) {
          changes.push(`role: ${target.role} -> ${params.role}`);
          target.role = params.role;
        }
        if (params.status && params.status !== target.status) {
          changes.push(`status: ${target.status} -> ${params.status}`);
          target.status = params.status;
          if (params.status === 'suspended') {
            await Session.updateMany(
              { userId: target._id, revokedAt: null },
              { $set: { revokedAt: new Date() } },
              { session: dbSession },
            );
          }
        }

        await target.save({ session: dbSession });

        await AuditLog.create(
          [
            {
              actorId: new mongoose.Types.ObjectId(params.actorId),
              role: params.actorRole,
              action: 'UPDATE_USER',
              entityType: 'User',
              entityId: target._id.toString(),
              diffSummary: changes.join(', ') || 'No changes',
              ip: params.ip,
            },
          ],
          { session: dbSession },
        );

        updatedPayload = {
          id: target._id.toString(),
          name: target.name,
          email: target.email,
          avatarUrl: target.avatarUrl || null,
          role: target.role,
          status: target.status,
        };
      });
    } finally {
      await dbSession.endSession();
    }

    return updatedPayload!;
  }
}

export const userService = new UserService();
