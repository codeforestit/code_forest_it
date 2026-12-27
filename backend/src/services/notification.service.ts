import nodemailer, { Transporter } from 'nodemailer';
import { env } from '../config/env';
import { EmailOutbox } from '../models/EmailOutbox';

const MAX_OUTBOX_ATTEMPTS = 5;

export class NotificationService {
  private isProcessingOutbox = false;
  private workerTimer: NodeJS.Timeout | null = null;
  private transporter: Transporter | null = null;

  private getTransporter(): Transporter {
    if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
      throw new Error('cPanel SMTP is not configured (set SMTP_HOST, SMTP_USER, SMTP_PASS in backend/.env)');
    }

    if (!this.transporter) {
      const secure = env.SMTP_SECURE.toLowerCase() === 'true' || env.SMTP_PORT === 465;
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        },
      });
    }

    return this.transporter;
  }

  async sendEmailViaSmtp(params: { to: string; subject: string; html: string }): Promise<void> {
    if (env.NODE_ENV === 'test') return;

    const transporter = this.getTransporter();
    await transporter.sendMail({
      from: env.EMAIL_FROM,
      to: params.to,
      subject: params.subject,
      html: params.html,
    });
  }

  async processEmailOutbox(limit = 20): Promise<{ processed: number; sent: number; failed: number }> {
    if (this.isProcessingOutbox) {
      return { processed: 0, sent: 0, failed: 0 };
    }

    this.isProcessingOutbox = true;
    let processed = 0;
    let sent = 0;
    let failed = 0;

    try {
      const now = new Date();
      const pendingJobs = await EmailOutbox.find({
        status: 'pending',
        nextRetryAt: { $lte: now },
        attempts: { $lt: MAX_OUTBOX_ATTEMPTS },
      })
        .sort({ nextRetryAt: 1 })
        .limit(limit);

      for (const job of pendingJobs) {
        processed += 1;
        try {
          await this.sendEmailViaSmtp({
            to: job.to,
            subject: job.subject,
            html: job.html,
          });
          job.status = 'sent';
          job.attempts += 1;
          job.lastError = '';
          await job.save();
          sent += 1;
        } catch (err) {
          job.attempts += 1;
          job.lastError = err instanceof Error ? err.message : String(err);

          if (job.attempts >= MAX_OUTBOX_ATTEMPTS) {
            job.status = 'failed';
          } else {
            // Exponential backoff: 2m, 4m, 8m, 16m
            const backoffMs = Math.pow(2, job.attempts) * 60 * 1000;
            job.nextRetryAt = new Date(Date.now() + backoffMs);
          }
          await job.save();
          failed += 1;
        }
      }
    } finally {
      this.isProcessingOutbox = false;
    }

    return { processed, sent, failed };
  }

  sendAdminAlert(params: {
    title: string;
    message: string;
    severity?: 'info' | 'warning' | 'critical';
  }): void {
    if (env.NODE_ENV === 'test') return;

    const prefix =
      params.severity === 'critical' ? '🚨' : params.severity === 'warning' ? '⚠️' : '📩';
    const text = `${prefix} *${params.title}*\n${params.message}`;

    // Telegram Bot Alert (non-blocking)
    if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
      const tgUrl = `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`;
      fetch(tgUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: env.TELEGRAM_CHAT_ID,
          text,
          parse_mode: 'Markdown',
        }),
      }).catch((err) => {
        console.warn('⚠️ Telegram alert failed (non-blocking):', err?.message || err);
      });
    }

    // Admin Email Alert via cPanel SMTP (non-blocking)
    if (env.ADMIN_ALERT_EMAIL) {
      this.sendEmailViaSmtp({
        to: env.ADMIN_ALERT_EMAIL,
        subject: `[Code Forest IT Alert] ${params.title}`,
        html: `<p><strong>${params.title}</strong></p><pre>${params.message}</pre>`,
      }).catch((err) => {
        console.warn('⚠️ Admin email alert failed (non-blocking):', err?.message || err);
      });
    }
  }

  startOutboxWorker(intervalMs = 60_000): void {
    if (env.NODE_ENV === 'test' || this.workerTimer) return;

    this.workerTimer = setInterval(() => {
      this.processEmailOutbox().catch((err) => {
        console.error('❌ EmailOutbox worker error:', err);
      });
    }, intervalMs);
  }

  stopOutboxWorker(): void {
    if (this.workerTimer) {
      clearInterval(this.workerTimer);
      this.workerTimer = null;
    }
  }
}

export const notificationService = new NotificationService();
