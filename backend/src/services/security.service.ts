import mongoose from 'mongoose';
import { AuditLog } from '../models/AuditLog';
import { BlockedIp } from '../models/BlockedIp';
import { SecurityEvent } from '../models/SecurityEvent';
import { Session } from '../models/Session';
import { AppError } from '../utils/AppError';
import { ipMatchesRule } from '../utils/ip';
import { notificationService } from './notification.service';

export class SecurityService {
  async listSecurityEvents(page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      SecurityEvent.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      SecurityEvent.countDocuments(),
    ]);
    return { items, meta: { page, limit, total } };
  }

  async listActiveSessions(page: number, limit: number) {
    const now = new Date();
    const filter = { revokedAt: null, expiresAt: { $gt: now } };
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      Session.find(filter)
        .populate('userId', 'name email role')
        .select('userId ip userAgent expiresAt createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Session.countDocuments(filter),
    ]);

    return { items, meta: { page, limit, total } };
  }

  async revokeSession(params: {
    sessionId: string;
    actorId: string;
    actorRole: string;
    ip: string;
  }) {
    const dbSession = await mongoose.startSession();
    try {
      await dbSession.withTransaction(async () => {
        const target = await Session.findById(params.sessionId).session(dbSession);
        if (!target) {
          throw new AppError(404, 'NOT_FOUND', 'Session not found');
        }

        target.revokedAt = new Date();
        await target.save({ session: dbSession });

        await AuditLog.create(
          [
            {
              actorId: new mongoose.Types.ObjectId(params.actorId),
              role: params.actorRole,
              action: 'REVOKE_SESSION',
              entityType: 'Session',
              entityId: target._id.toString(),
              diffSummary: `Revoked session for IP ${target.ip}`,
              ip: params.ip,
            },
          ],
          { session: dbSession },
        );
      });
    } finally {
      await dbSession.endSession();
    }

    return { revoked: true };
  }

  async listBlockedIps() {
    const now = new Date();
    return BlockedIp.find({
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    })
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .lean();
  }

  async blockIp(params: {
    cidrOrIp: string;
    reason: string;
    expiresAt?: string | null;
    actorId: string;
    actorRole: string;
    actorIp: string;
  }) {
    if (params.actorIp && ipMatchesRule(params.actorIp, params.cidrOrIp)) {
      throw new AppError(
        400,
        'SELF_IP_BLOCK_FORBIDDEN',
        'You cannot block your own active IP address',
      );
    }

    const dbSession = await mongoose.startSession();
    let createdId = '';

    try {
      await dbSession.withTransaction(async () => {
        const existing = await BlockedIp.findOne({ cidrOrIp: params.cidrOrIp }).session(dbSession);
        if (existing) {
          throw new AppError(409, 'VALIDATION_ERROR', 'This IP or CIDR is already blocked');
        }

        const [created] = await BlockedIp.create(
          [
            {
              cidrOrIp: params.cidrOrIp,
              reason: params.reason,
              expiresAt: params.expiresAt ? new Date(params.expiresAt) : null,
              createdBy: new mongoose.Types.ObjectId(params.actorId),
            },
          ],
          { session: dbSession },
        );

        createdId = created._id.toString();

        await AuditLog.create(
          [
            {
              actorId: new mongoose.Types.ObjectId(params.actorId),
              role: params.actorRole,
              action: 'BLOCK_IP',
              entityType: 'BlockedIp',
              entityId: createdId,
              diffSummary: `Blocked ${params.cidrOrIp} (${params.reason})`,
              ip: params.actorIp,
            },
          ],
          { session: dbSession },
        );
      });
    } finally {
      await dbSession.endSession();
    }

    notificationService.sendAdminAlert({
      title: 'IP Address Blocked',
      message: `Rule: ${params.cidrOrIp}\nReason: ${params.reason}`,
      severity: 'warning',
    });

    return { id: createdId, cidrOrIp: params.cidrOrIp };
  }

  async unblockIp(params: {
    id: string;
    actorId: string;
    actorRole: string;
    ip: string;
  }) {
    const dbSession = await mongoose.startSession();
    try {
      await dbSession.withTransaction(async () => {
        const rule = await BlockedIp.findById(params.id).session(dbSession);
        if (!rule) {
          throw new AppError(404, 'NOT_FOUND', 'Blocked IP rule not found');
        }

        await BlockedIp.deleteOne({ _id: rule._id }, { session: dbSession });

        await AuditLog.create(
          [
            {
              actorId: new mongoose.Types.ObjectId(params.actorId),
              role: params.actorRole,
              action: 'UNBLOCK_IP',
              entityType: 'BlockedIp',
              entityId: rule._id.toString(),
              diffSummary: `Unblocked ${rule.cidrOrIp}`,
              ip: params.ip,
            },
          ],
          { session: dbSession },
        );
      });
    } finally {
      await dbSession.endSession();
    }

    return { unblocked: true };
  }

  async listAuditLogs(page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      AuditLog.find()
        .populate('actorId', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AuditLog.countDocuments(),
    ]);
    return { items, meta: { page, limit, total } };
  }
}

export const securityService = new SecurityService();
