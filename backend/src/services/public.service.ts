import mongoose from 'mongoose';
import { ClickEvent, ClickEventType } from '../models/ClickEvent';
import { CmsEntityType, CmsItem } from '../models/CmsItem';
import { EmailOutbox } from '../models/EmailOutbox';
import { Lead } from '../models/Lead';
import { SecurityEvent } from '../models/SecurityEvent';
import { SiteSettings } from '../models/SiteSettings';
import { BilingualText } from '../models/shared';
import { AppError } from '../utils/AppError';
import { generateLeadReferenceId } from '../utils/referenceId';
import { verifyTurnstileToken } from '../utils/turnstile';
import { notificationService } from './notification.service';

function localizeText(field: BilingualText | undefined, locale: 'en' | 'bn'): string {
  if (!field) return '';
  if (locale === 'bn' && field.bn && field.bn.trim().length > 0) {
    return field.bn;
  }
  return field.en || '';
}

function formatPublicCmsItem(item: Record<string, unknown>, locale: 'en' | 'bn') {
  const title = item.title as BilingualText | undefined;
  const summary = item.summary as BilingualText | undefined;
  const body = item.body as BilingualText | undefined;
  const seo = item.seo as { metaTitle?: BilingualText; metaDescription?: BilingualText } | undefined;
  const roiMetrics = item.roiMetrics as Array<{ label?: BilingualText; value: string }> | undefined;

  return {
    id: String(item._id),
    entityType: item.entityType,
    slug: item.slug,
    title: localizeText(title, locale),
    summary: localizeText(summary, locale),
    body: localizeText(body, locale),
    pricing: item.pricing ?? null,
    saasMeta: item.saasMeta ?? null,
    roiMetrics: (roiMetrics || []).map((m) => ({
      label: localizeText(m.label, locale),
      value: m.value,
    })),
    coverImage: item.coverImageId ?? null,
    galleryImages: item.galleryImageIds ?? [],
    seo: {
      metaTitle: localizeText(seo?.metaTitle, locale),
      metaDescription: localizeText(seo?.metaDescription, locale),
    },
    publishedAt: item.publishedAt,
  };
}

export class PublicService {
  async getSiteSettings(locale: 'en' | 'bn' = 'en') {
    const settings = await SiteSettings.findOne({ key: 'global' }).lean();
    if (!settings) {
      return {
        heroTitle: '',
        heroSubtitle: '',
        whatsappUrl: '',
        contactEmail: '',
        turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '',
        socialLinks: {},
        defaultSeo: { metaTitle: '', metaDescription: '' },
        header: {
          brandName: 'Code Forest IT',
          logoBadge: 'CF',
          logoUrl: '',
          navLinks: [],
          ctaLabel: '',
          ctaHref: '/contact',
        },
        footer: {
          tagline: '',
          copyrightText: '',
          companyLinks: [],
          legalLinks: [],
        },
      };
    }

    return {
      heroTitle: localizeText(settings.heroTitle, locale),
      heroSubtitle: localizeText(settings.heroSubtitle, locale),
      whatsappUrl: settings.whatsappUrl,
      contactEmail: settings.contactEmail,
      turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '',
      socialLinks: settings.socialLinks,
      defaultSeo: {
        metaTitle: localizeText(settings.defaultSeo?.metaTitle, locale),
        metaDescription: localizeText(settings.defaultSeo?.metaDescription, locale),
      },
      header: {
        brandName: settings.header?.brandName || 'Code Forest IT',
        logoBadge: settings.header?.logoBadge || 'CF',
        logoUrl: settings.header?.logoUrl || '',
        navLinks: (settings.header?.navLinks || [])
          .filter((l) => l.visible !== false)
          .map((l) => ({
            label: localizeText(l.label, locale),
            href: l.href,
            visible: l.visible !== false,
          })),
        ctaLabel: localizeText(settings.header?.ctaLabel, locale),
        ctaHref: settings.header?.ctaHref || '/contact',
      },
      footer: {
        tagline: localizeText(settings.footer?.tagline, locale),
        copyrightText: localizeText(settings.footer?.copyrightText, locale),
        companyLinks: (settings.footer?.companyLinks || []).map((l) => ({
          label: localizeText(l.label, locale),
          href: l.href,
        })),
        legalLinks: (settings.footer?.legalLinks || []).map((l) => ({
          label: localizeText(l.label, locale),
          href: l.href,
        })),
      },
    };
  }

  async listPublishedCms(query: {
    entityType?: CmsEntityType;
    locale: 'en' | 'bn';
    page: number;
    limit: number;
  }) {
    const filter: Record<string, unknown> = { status: 'published' };
    if (query.entityType) {
      filter.entityType = query.entityType;
    }

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      CmsItem.find(filter)
        .populate('coverImageId', 'url altText')
        .populate('galleryImageIds', 'url altText')
        .sort({ sortOrder: 1, publishedAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      CmsItem.countDocuments(filter),
    ]);

    return {
      items: items.map((item) =>
        formatPublicCmsItem(item as unknown as Record<string, unknown>, query.locale),
      ),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
      },
    };
  }

  async getPublishedCmsBySlug(entityType: CmsEntityType, slug: string, locale: 'en' | 'bn') {
    const item = await CmsItem.findOne({
      entityType,
      slug,
      status: 'published',
    })
      .populate('coverImageId', 'url altText')
      .populate('galleryImageIds', 'url altText')
      .lean();

    if (!item) {
      throw new AppError(404, 'NOT_FOUND', 'Published content not found');
    }

    return formatPublicCmsItem(item as unknown as Record<string, unknown>, locale);
  }

  async getBookedSlots(date: string): Promise<string[]> {
    const existing = await Lead.find({
      type: 'discovery_booking',
      'booking.date': date,
      pipelineStatus: { $ne: 'lost' },
    })
      .select('booking.slot')
      .lean();

    return existing
      .map((item) => item.booking?.slot)
      .filter((s): s is string => Boolean(s));
  }

  async submitLead(params: {
    type: 'service_quote' | 'discovery_booking' | 'support';
    market: 'BD' | 'Foreign';
    name: string;
    email?: string;
    phone?: string;
    serviceType?: string;
    budgetRange?: string;
    timeline?: string;
    message?: string;
    booking?: {
      date: string;
      slot: string;
      timezone: string;
      platform: 'Google Meet' | 'Zoom' | 'WhatsApp Call';
    };
    source?: string;
    locale: 'en' | 'bn';
    turnstileToken: string;
    website_hp: string;
    ip: string;
    userAgent: string;
  }) {
    // Honeypot check
    if (params.website_hp && params.website_hp.trim().length > 0) {
      await SecurityEvent.create({
        eventType: 'bot_rejected',
        ip: params.ip,
        userAgent: params.userAgent,
        details: 'Honeypot field populated on public lead form',
      });
      throw new AppError(403, 'BOT_VERIFICATION_FAILED', 'Bot verification failed');
    }

    // Turnstile check
    const turnstileOk = await verifyTurnstileToken(params.turnstileToken, params.ip);
    if (!turnstileOk) {
      await SecurityEvent.create({
        eventType: 'bot_rejected',
        ip: params.ip,
        userAgent: params.userAgent,
        details: 'Cloudflare Turnstile verification failed',
      });
      throw new AppError(403, 'BOT_VERIFICATION_FAILED', 'Bot verification failed');
    }

    const cleanEmail = params.email?.trim() || undefined;
    const cleanPhone = params.phone?.trim() || undefined;

    const dbSession = await mongoose.startSession();
    let referenceId = '';

    try {
      await dbSession.withTransaction(async () => {
        if (params.type === 'discovery_booking' && params.booking) {
          const slotTaken = await Lead.findOne({
            type: 'discovery_booking',
            'booking.date': params.booking.date,
            'booking.slot': params.booking.slot,
            pipelineStatus: { $ne: 'lost' },
          })
            .select('_id')
            .session(dbSession)
            .lean();

          if (slotTaken) {
            throw new AppError(
              409,
              'VERSION_CONFLICT',
              'This time slot is already booked. Please select another available slot.',
            );
          }
        }

        const duplicateOrConditions: Array<Record<string, string>> = [];
        if (cleanEmail) duplicateOrConditions.push({ email: cleanEmail });
        if (cleanPhone) duplicateOrConditions.push({ phone: cleanPhone });

        const existingLead =
          duplicateOrConditions.length > 0
            ? await Lead.findOne({ $or: duplicateOrConditions })
                .sort({ createdAt: 1 })
                .select('_id')
                .session(dbSession)
                .lean()
            : null;

        referenceId = await generateLeadReferenceId(dbSession);
        const initialStatus = params.type === 'support' ? 'open' : 'new';
        const scheduledAt =
          params.booking?.date ? new Date(`${params.booking.date}T00:00:00.000Z`) : null;

        const [createdLead] = await Lead.create(
          [
            {
              referenceId,
              type: params.type,
              market: params.market,
              name: params.name,
              email: cleanEmail,
              phone: cleanPhone,
              serviceType:
                params.serviceType ||
                (params.type === 'discovery_booking' ? 'Discovery Call Booking' : undefined),
              budgetRange: params.budgetRange,
              timeline: params.timeline,
              message: params.message,
              booking: params.booking,
              scheduledAt,
              source:
                params.source ||
                (params.type === 'discovery_booking' ? 'booking_form' : 'website_form'),
              locale: params.locale,
              pipelineStatus: initialStatus,
              possibleDuplicateOf: existingLead?._id ?? null,
            },
          ],
          { session: dbSession },
        );

        if (cleanEmail) {
          const isBooking = params.type === 'discovery_booking' && params.booking;
          const subject = isBooking
            ? params.locale === 'bn'
              ? `কোড ফরেস্ট আইটি — কল বুকিং নিশ্চিত হয়েছে (${referenceId})`
              : `Code Forest IT — Discovery Call Confirmed (${referenceId})`
            : params.locale === 'bn'
              ? `কোড ফরেস্ট আইটি — আপনার অনুরোধ গ্রহণ করা হয়েছে (${referenceId})`
              : `Code Forest IT — We received your request (${referenceId})`;

          const bookingBlock = isBooking
            ? `<p><strong>Date:</strong> ${params.booking!.date} · <strong>Time:</strong> ${params.booking!.slot} (${params.booking!.timezone})<br/><strong>Platform:</strong> ${params.booking!.platform}</p>`
            : '';

          const html =
            params.locale === 'bn'
              ? `<p>প্রিয় ${params.name},</p><p>আপনার অনুরোধটি আমরা গ্রহণ করেছি। রেফারেন্স আইডি: <strong>${referenceId}</strong>।</p>${bookingBlock}<p>আমাদের টিম শীঘ্রই যোগাযোগ করবে।</p>`
              : `<p>Hi ${params.name},</p><p>Thank you for reaching out to Code Forest IT. Your reference ID is <strong>${referenceId}</strong>.</p>${bookingBlock}<p>Our team will get back to you shortly.</p>`;

          await EmailOutbox.create(
            [
              {
                to: cleanEmail,
                subject,
                html,
                status: 'pending',
                relatedLeadId: createdLead._id,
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

    const confirmationMessage =
      params.locale === 'bn'
        ? 'ধন্যবাদ! আপনার অনুরোধটি সফলভাবে গ্রহণ করা হয়েছে।'
        : 'Thank you! We received your request.';

    void notificationService.processEmailOutbox(5);
    notificationService.sendAdminAlert({
      title: params.type === 'support' ? `New Support Ticket (${referenceId})` : `New Lead (${referenceId})`,
      message: `Market: ${params.market}\nName: ${params.name}\nService: ${params.serviceType || 'N/A'}\nBudget: ${params.budgetRange || 'N/A'}`,
      severity: 'info',
    });

    return {
      referenceId,
      message: confirmationMessage,
    };
  }

  async recordClickEvent(params: {
    eventType: ClickEventType;
    targetId: string;
    locale: 'en' | 'bn';
  }) {
    await ClickEvent.create({
      eventType: params.eventType,
      targetId: params.targetId,
      locale: params.locale,
    });
    return { recorded: true };
  }
}

export const publicService = new PublicService();
