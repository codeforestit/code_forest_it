import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { AuditLog } from '../models/AuditLog';
import { SecurityEvent } from '../models/SecurityEvent';
import { Session } from '../models/Session';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';
import { generateOpaqueToken, hashToken, signAccessToken } from '../utils/tokens';
import { notificationService } from './notification.service';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export class AuthService {
  async login(params: { email: string; password: string; ip: string; userAgent: string }) {
    const user = await User.findOne({ email: params.email });

    if (!user) {
      await SecurityEvent.create({
        eventType: 'failed_login',
        ip: params.ip,
        userAgent: params.userAgent,
        emailAttempted: params.email,
        details: 'Unknown email address',
      });
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid email or password');
    }

    if (user.status !== 'active') {
      throw new AppError(403, 'FORBIDDEN', 'Account is not active');
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new AppError(423, 'ACCOUNT_LOCKED', 'Account temporarily locked due to failed logins');
    }

    const valid = user.passwordHash ? await bcrypt.compare(params.password, user.passwordHash) : false;
    if (!valid) {
      user.failedLoginCount += 1;
      if (user.failedLoginCount >= MAX_FAILED_ATTEMPTS) {
        user.lockedUntil = new Date(Date.now() + LOCKOUT_DURATION_MS);
      }
      await user.save();

      await SecurityEvent.create({
        eventType: 'failed_login',
        ip: params.ip,
        userAgent: params.userAgent,
        emailAttempted: params.email,
        details: `Failed attempt ${user.failedLoginCount}/${MAX_FAILED_ATTEMPTS}`,
      });

      if (user.lockedUntil && user.lockedUntil > new Date()) {
        notificationService.sendAdminAlert({
          title: 'Admin Account Locked (5+ Failed Logins)',
          message: `Email: ${params.email}\nIP: ${params.ip}`,
          severity: 'critical',
        });
        throw new AppError(423, 'ACCOUNT_LOCKED', 'Account temporarily locked due to failed logins');
      }
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid email or password');
    }

    user.failedLoginCount = 0;
    user.lockedUntil = null;
    user.lastLoginAt = new Date();
    await user.save();

    const rawRefreshToken = generateOpaqueToken();
    await Session.create({
      userId: user._id,
      refreshTokenHash: hashToken(rawRefreshToken),
      ip: params.ip,
      userAgent: params.userAgent,
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    });

    const accessToken = signAccessToken({
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl || null,
        role: user.role,
      },
    };
  }

  async refresh(params: { rawRefreshToken: string; ip: string; userAgent: string }) {
    const tokenHash = hashToken(params.rawRefreshToken);
    const existingSession = await Session.findOne({ refreshTokenHash: tokenHash });

    if (!existingSession) {
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid refresh session');
    }

    // Reuse detection: if an already-revoked token is replayed, revoke all sessions for that user
    if (existingSession.revokedAt) {
      await Session.updateMany(
        { userId: existingSession.userId, revokedAt: null },
        { $set: { revokedAt: new Date() } },
      );
      await SecurityEvent.create({
        eventType: 'failed_login',
        ip: params.ip,
        userAgent: params.userAgent,
        details: `Refresh token reuse detected for userId=${existingSession.userId.toString()}`,
      });
      throw new AppError(401, 'UNAUTHORIZED', 'Session compromised; please log in again');
    }

    if (existingSession.expiresAt <= new Date()) {
      throw new AppError(401, 'UNAUTHORIZED', 'Refresh session expired');
    }

    const user = await User.findById(existingSession.userId);
    if (!user || user.status !== 'active') {
      throw new AppError(401, 'UNAUTHORIZED', 'Account is inactive');
    }

    // Rotate refresh token atomically
    const newRawRefreshToken = generateOpaqueToken();
    existingSession.revokedAt = new Date();
    await existingSession.save();

    await Session.create({
      userId: user._id,
      refreshTokenHash: hashToken(newRawRefreshToken),
      ip: params.ip,
      userAgent: params.userAgent,
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    });

    const accessToken = signAccessToken({
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
    });

    return { accessToken, refreshToken: newRawRefreshToken };
  }

  async logout(rawRefreshToken?: string): Promise<void> {
    if (!rawRefreshToken) return;
    await Session.updateOne(
      { refreshTokenHash: hashToken(rawRefreshToken), revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  }

  async me(userId: string) {
    const user = await User.findById(userId).select('name email avatarUrl role status lastLoginAt').lean();
    if (!user) {
      throw new AppError(404, 'NOT_FOUND', 'User not found');
    }
    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl || null,
      role: user.role,
      status: user.status,
      lastLoginAt: user.lastLoginAt,
    };
  }

  async acceptInvite(params: { token: string; password: string; ip: string }) {
    const tokenHash = hashToken(params.token);
    const user = await User.findOne({
      inviteTokenHash: tokenHash,
      inviteExpiresAt: { $gt: new Date() },
      status: 'invited',
    });

    if (!user) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid or expired invite token');
    }

    user.passwordHash = await bcrypt.hash(params.password, 12);
    user.status = 'active';
    user.inviteTokenHash = null;
    user.inviteExpiresAt = null;
    await user.save();

    await AuditLog.create({
      actorId: user._id,
      role: user.role,
      action: 'ACCEPT_INVITE',
      entityType: 'User',
      entityId: user._id.toString(),
      ip: params.ip,
    });

    return { message: 'Account activated' };
  }

  async forgotPassword(email: string): Promise<{ resetToken?: string }> {
    const user = await User.findOne({ email, status: 'active' });
    if (!user) {
      return {};
    }

    const rawResetToken = generateOpaqueToken();
    user.resetTokenHash = hashToken(rawResetToken);
    user.resetExpiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();

    // Email dispatch will be hooked in Step 8 (NotificationService)
    return { resetToken: rawResetToken };
  }

  async resetPassword(params: { token: string; password: string; ip: string }) {
    const tokenHash = hashToken(params.token);
    const dbSession = await mongoose.startSession();
    try {
      await dbSession.withTransaction(async () => {
        const user = await User.findOne({
          resetTokenHash: tokenHash,
          resetExpiresAt: { $gt: new Date() },
        }).session(dbSession);

        if (!user) {
          throw new AppError(400, 'VALIDATION_ERROR', 'Invalid or expired reset token');
        }

        user.passwordHash = await bcrypt.hash(params.password, 12);
        user.resetTokenHash = null;
        user.resetExpiresAt = null;
        user.failedLoginCount = 0;
        user.lockedUntil = null;
        await user.save({ session: dbSession });

        await Session.updateMany(
          { userId: user._id, revokedAt: null },
          { $set: { revokedAt: new Date() } },
          { session: dbSession },
        );

        await AuditLog.create(
          [
            {
              actorId: user._id,
              role: user.role,
              action: 'RESET_PASSWORD',
              entityType: 'User',
              entityId: user._id.toString(),
              ip: params.ip,
            },
          ],
          { session: dbSession },
        );
      });
    } finally {
      await dbSession.endSession();
    }

    return { message: 'Password updated successfully' };
  }
}

export const authService = new AuthService();
