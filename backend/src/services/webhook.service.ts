import mongoose from 'mongoose';
import { EmailOutbox } from '../models/EmailOutbox';
import { Lead, LeadMarket } from '../models/Lead';
import { SecurityEvent } from '../models/SecurityEvent';
import { AppError } from '../utils/AppError';
import { verifyCalendlySignature } from '../utils/calendly';
import { generateLeadReferenceId } from '../utils/referenceId';
import { notificationService } from './notification.service';

interface CalendlyQuestionAnswer {
  question?: string;
  answer?: string;
}

interface CalendlyWebhookPayload {
  event?: 'invitee.created' | 'invitee.canceled' | string;
  payload?: {
    uri?: string;
    name?: string;
    email?: string;
    scheduled_event?: {
      start_time?: string;
      name?: string;
    };
    questions_and_answers?: CalendlyQuestionAnswer[];
  };
}

function mapCalendlyAnswers(qas: CalendlyQuestionAnswer[] = []) {
  let market: LeadMarket = 'Foreign';
  let serviceType = 'Discovery Call';
  let budgetRange = '';

  for (const qa of qas) {
    const q = (qa.question || '').toLowerCase();
    const a = (qa.answer || '').trim();
    if (!a) continue;

    if (q.includes('market') || q.includes('country') || q.includes('location')) {
      if (a.toLowerCase().includes('bangladesh') || a.toLowerCase() === 'bd') {
        market = 'BD';
      }
    } else if (q.includes('service') || q.includes('project')) {
      serviceType = a;
    } else if (q.includes('budget')) {
      budgetRange = a;
    }
  }

  return { market, serviceType, budgetRange };
}

export class WebhookService {
  async handleCalendlyWebhook(params: {
    signatureHeader: string | undefined;
    rawBody: Buffer | undefined;
    body: CalendlyWebhookPayload;
    ip: string;
    userAgent: string;
  }) {
    const isValidSig = verifyCalendlySignature(params.signatureHeader, params.rawBody);
    if (!isValidSig) {
      await SecurityEvent.create({
        eventType: 'invalid_webhook_sig',
        ip: params.ip,
        userAgent: params.userAgent,
        details: 'Calendly webhook signature verification failed',
      });
      throw new AppError(401, 'INVALID_WEBHOOK_SIGNATURE', 'Invalid Calendly webhook signature');
    }

    const eventType = params.body?.event;
    const payload = params.body?.payload;
    const externalEventId = payload?.uri;

    if (!externalEventId) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Missing Calendly event URI');
    }

    if (eventType === 'invitee.canceled') {
      const existing = await Lead.findOneAndUpdate(
        { externalEventId },
        { $set: { pipelineStatus: 'lost' } },
        { new: true },
      );

      return {
        synced: true,
        referenceId: existing?.referenceId ?? null,
      };
    }

    if (eventType !== 'invitee.created') {
      return { synced: false, ignored: true };
    }

    const existingIdempotent = await Lead.findOne({ externalEventId }).lean();
    if (existingIdempotent) {
      return {
        synced: true,
        referenceId: existingIdempotent.referenceId,
        idempotent: true,
      };
    }

    const { market, serviceType, budgetRange } = mapCalendlyAnswers(payload?.questions_and_answers);
    const inviteeEmail = payload?.email?.trim().toLowerCase() || undefined;
    const inviteeName = payload?.name?.trim() || 'Calendly Invitee';
    const scheduledAt = payload?.scheduled_event?.start_time
      ? new Date(payload.scheduled_event.start_time)
      : null;

    const dbSession = await mongoose.startSession();
    let referenceId = '';

    try {
      await dbSession.withTransaction(async () => {
        const duplicateLead = inviteeEmail
          ? await Lead.findOne({ email: inviteeEmail }).select('_id').session(dbSession).lean()
          : null;

        referenceId = await generateLeadReferenceId(dbSession);

        const [created] = await Lead.create(
          [
            {
              referenceId,
              type: 'calendly_booking',
              market,
              name: inviteeName,
              email: inviteeEmail,
              serviceType: payload?.scheduled_event?.name || serviceType,
              budgetRange,
              source: 'calendly',
              locale: 'en',
              pipelineStatus: 'new',
              externalEventId,
              scheduledAt,
              possibleDuplicateOf: duplicateLead?._id ?? null,
            },
          ],
          { session: dbSession },
        );

        if (inviteeEmail) {
          await EmailOutbox.create(
            [
              {
                to: inviteeEmail,
                subject: `Code Forest IT — Discovery Call Confirmed (${referenceId})`,
                html: `<p>Hi ${inviteeName},</p><p>Your discovery call with Code Forest IT is synced under reference ID <strong>${referenceId}</strong>.</p>`,
                status: 'pending',
                relatedLeadId: created._id,
                nextRetryAt: new Date(),
              },
            ],
            { session: dbSession },
          );
        }
      });
    } finally {
      await dbSession.endSession();
    }

    void notificationService.processEmailOutbox(5);
    notificationService.sendAdminAlert({
      title: `New Calendly Booking (${referenceId})`,
      message: `Name: ${inviteeName}\nMarket: ${market}\nService: ${serviceType}`,
      severity: 'info',
    });

    return { synced: true, referenceId };
  }
}

export const webhookService = new WebhookService();
