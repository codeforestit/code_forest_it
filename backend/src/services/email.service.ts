import mongoose, { Types } from 'mongoose';
import sanitizeHtml from 'sanitize-html';
import { env } from '../config/env';
import { AuditLog } from '../models/AuditLog';
import { EmailOutbox } from '../models/EmailOutbox';
import { Lead } from '../models/Lead';
import { AppError } from '../utils/AppError';
import { notificationService } from './notification.service';

function sanitizeEmailHtml(rawHtml: string): string {
  return sanitizeHtml(rawHtml, {
    allowedTags: [
      'html',
      'head',
      'body',
      'style',
      'div',
      'span',
      'p',
      'br',
      'hr',
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'strong',
      'b',
      'em',
      'i',
      'u',
      'a',
      'img',
      'ul',
      'ol',
      'li',
      'table',
      'thead',
      'tbody',
      'tfoot',
      'tr',
      'th',
      'td',
      'blockquote',
      'pre',
      'code',
    ],
    allowedAttributes: {
      '*': ['style', 'class', 'align', 'valign', 'bgcolor', 'width', 'height', 'border', 'cellpadding', 'cellspacing'],
      a: ['href', 'target', 'rel'],
      img: ['src', 'alt', 'width', 'height'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowVulnerableTags: true,
  });
}

function applyPlaceholders(
  template: string,
  vars: { name: string; referenceId: string; serviceType: string },
): string {
  return template
    .replace(/\{\{\s*name\s*\}\}/gi, vars.name)
    .replace(/\{\{\s*referenceId\s*\}\}/gi, vars.referenceId)
    .replace(/\{\{\s*serviceType\s*\}\}/gi, vars.serviceType);
}

export class EmailService {
  async listHistory(query: { status?: string; page: number; limit: number }) {
    const filter: Record<string, unknown> = {};
    if (query.status) filter.status = query.status;

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      EmailOutbox.find(filter)
        .populate('relatedLeadId', 'referenceId name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      EmailOutbox.countDocuments(filter),
    ]);

    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
        smtpConfigured: Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS),
        emailFrom: env.EMAIL_FROM,
      },
    };
  }

  async sendCustomEmails(params: {
    leadIds: string[];
    manualEmails: string[];
    subject: string;
    html: string;
    actorId: string;
    actorRole: string;
    ip: string;
  }) {
    const safeHtmlTemplate = sanitizeEmailHtml(params.html);
    if (!safeHtmlTemplate.trim()) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Email HTML content cannot be empty.');
    }

    const targetsMap = new Map<
      string,
      { to: string; name: string; referenceId: string; serviceType: string; leadId?: Types.ObjectId }
    >();

    if (params.leadIds.length > 0) {
      const leads = await Lead.find({ _id: { $in: params.leadIds } })
        .select('name email referenceId serviceType')
        .lean();

      for (const lead of leads) {
        if (lead.email) {
          const email = lead.email.toLowerCase().trim();
          targetsMap.set(email, {
            to: email,
            name: lead.name || 'Valued Client',
            referenceId: lead.referenceId || 'CF-CLIENT',
            serviceType: lead.serviceType || 'Software Consultation',
            leadId: lead._id as Types.ObjectId,
          });
        }
      }
    }

    for (const rawEmail of params.manualEmails) {
      const email = rawEmail.toLowerCase().trim();
      if (!targetsMap.has(email)) {
        targetsMap.set(email, {
          to: email,
          name: 'Valued Client',
          referenceId: 'CF-DIRECT',
          serviceType: 'Code Forest IT Services',
        });
      }
    }

    const targets = Array.from(targetsMap.values());
    if (targets.length === 0) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'None of the selected clients have an email address on file.',
      );
    }

    const dbSession = await mongoose.startSession();
    let createdDocs: unknown[] = [];

    try {
      await dbSession.withTransaction(async () => {
        const docs = targets.map((t) => ({
          to: t.to,
          subject: applyPlaceholders(params.subject, t),
          html: applyPlaceholders(safeHtmlTemplate, t),
          status: 'pending' as const,
          attempts: 0,
          relatedLeadId: t.leadId,
          nextRetryAt: new Date(),
        }));

        createdDocs = await EmailOutbox.insertMany(docs, { session: dbSession });

        await AuditLog.create(
          [
            {
              actorId: new mongoose.Types.ObjectId(params.actorId),
              role: params.actorRole,
              action: 'SEND_CUSTOM_EMAIL',
              entityType: 'EmailOutbox',
              entityId: String(targets.length),
              diffSummary: `Queued custom HTML email "${params.subject}" to ${targets.length} recipient(s)`,
              ip: params.ip,
            },
          ],
          { session: dbSession },
        );
      });
    } finally {
      await dbSession.endSession();
    }

    // Attempt immediate delivery via cPanel SMTP (non-blocking if SMTP fails or isn't configured yet)
    const delivery = await notificationService.processEmailOutbox(targets.length).catch(() => ({
      processed: targets.length,
      sent: 0,
      failed: targets.length,
    }));

    return {
      queuedCount: createdDocs.length,
      delivery,
      smtpConfigured: Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS),
    };
  }

  async retryEmail(id: string) {
    const emailDoc = await EmailOutbox.findByIdAndUpdate(
      id,
      { $set: { status: 'pending', attempts: 0, nextRetryAt: new Date(), lastError: '' } },
      { new: true },
    );

    if (!emailDoc) {
      throw new AppError(404, 'NOT_FOUND', 'Email outbox record not found');
    }

    const delivery = await notificationService.processEmailOutbox(5);
    return { emailId: id, delivery };
  }
}

export const emailService = new EmailService();
