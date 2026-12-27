import mongoose from 'mongoose';
import { AuditLog } from '../models/AuditLog';
import { CmsEntityType, CmsItem, CmsStatus } from '../models/CmsItem';
import { SiteSettings } from '../models/SiteSettings';
import { AppError } from '../utils/AppError';
import { triggerIsrRevalidation } from '../utils/revalidate';
import { sanitizeRichText } from '../utils/sanitize';

function sanitizeCmsPayload<T extends Record<string, unknown>>(payload: T): T {
  const cloned = { ...payload } as Record<string, unknown>;
  if (cloned.body && typeof cloned.body === 'object') {
    const bodyObj = cloned.body as { en?: string; bn?: string };
    cloned.body = {
      en: sanitizeRichText(bodyObj.en),
      bn: sanitizeRichText(bodyObj.bn),
    };
  }
  return cloned as T;
}

export class CmsService {
  async listAdminItems(query: {
    entityType?: CmsEntityType;
    status?: CmsStatus;
    page: number;
    limit: number;
  }) {
    const filter: Record<string, unknown> = {};
    if (query.entityType) filter.entityType = query.entityType;
    if (query.status) filter.status = query.status;

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      CmsItem.find(filter)
        .populate('coverImageId', 'url altText')
        .sort({ sortOrder: 1, updatedAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      CmsItem.countDocuments(filter),
    ]);

    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
      },
    };
  }

  async getPreviewById(id: string) {
    const item = await CmsItem.findById(id)
      .populate('coverImageId', 'url altText')
      .populate('galleryImageIds', 'url altText')
      .lean();

    if (!item) {
      throw new AppError(404, 'NOT_FOUND', 'CMS item not found');
    }
    return item;
  }

  async createItem(params: {
    payload: Record<string, unknown>;
    actorId: string;
    actorRole: string;
    ip: string;
  }) {
    const sanitized = sanitizeCmsPayload(params.payload);
    const dbSession = await mongoose.startSession();
    let createdDocId = '';
    let createdStatus = 'draft';

    try {
      await dbSession.withTransaction(async () => {
        const existing = await CmsItem.findOne({
          entityType: sanitized.entityType,
          slug: sanitized.slug,
        }).session(dbSession);

        if (existing) {
          throw new AppError(409, 'DUPLICATE_SLUG', 'Slug already exists for this entity type');
        }

        const publishedAt = sanitized.status === 'published' ? new Date() : null;
        const [created] = await CmsItem.create(
          [
            {
              ...sanitized,
              publishedAt,
              updatedBy: new mongoose.Types.ObjectId(params.actorId),
              version: 1,
            },
          ],
          { session: dbSession },
        );

        createdDocId = created._id.toString();
        createdStatus = created.status;

        await AuditLog.create(
          [
            {
              actorId: new mongoose.Types.ObjectId(params.actorId),
              role: params.actorRole,
              action: 'CREATE_CMS_ITEM',
              entityType: String(sanitized.entityType),
              entityId: createdDocId,
              diffSummary: `Created slug=${String(sanitized.slug)} (${createdStatus})`,
              ip: params.ip,
            },
          ],
          { session: dbSession },
        );
      });
    } finally {
      await dbSession.endSession();
    }

    if (createdStatus === 'published') {
      triggerIsrRevalidation(['/']);
    }

    return { id: createdDocId, status: createdStatus, version: 1 };
  }

  async updateItem(params: {
    id: string;
    payload: Record<string, unknown> & { version: number };
    actorId: string;
    actorRole: string;
    ip: string;
  }) {
    const { version, ...rest } = sanitizeCmsPayload(params.payload);
    const dbSession = await mongoose.startSession();
    let updatedDoc: { id: string; version: number; status: CmsStatus } | null = null;

    try {
      await dbSession.withTransaction(async () => {
        const current = await CmsItem.findById(params.id).session(dbSession);
        if (!current) {
          throw new AppError(404, 'NOT_FOUND', 'CMS item not found');
        }

        if (rest.slug && rest.slug !== current.slug) {
          const slugConflict = await CmsItem.findOne({
            entityType: current.entityType,
            slug: rest.slug,
            _id: { $ne: current._id },
          }).session(dbSession);
          if (slugConflict) {
            throw new AppError(409, 'DUPLICATE_SLUG', 'Slug already exists for this entity type');
          }
        }

        const updateSet: Record<string, unknown> = {
          ...rest,
          updatedBy: new mongoose.Types.ObjectId(params.actorId),
        };

        if (rest.status === 'published' && !current.publishedAt) {
          updateSet.publishedAt = new Date();
        }

        const updated = await CmsItem.findOneAndUpdate(
          { _id: current._id, version },
          { $set: updateSet, $inc: { version: 1 } },
          { new: true, session: dbSession },
        );

        if (!updated) {
          throw new AppError(
            409,
            'VERSION_CONFLICT',
            'Item was modified by another admin. Please refresh and try again.',
          );
        }

        await AuditLog.create(
          [
            {
              actorId: new mongoose.Types.ObjectId(params.actorId),
              role: params.actorRole,
              action: 'UPDATE_CMS_ITEM',
              entityType: updated.entityType,
              entityId: updated._id.toString(),
              diffSummary: `Updated slug=${updated.slug} to v${updated.version} (${updated.status})`,
              ip: params.ip,
            },
          ],
          { session: dbSession },
        );

        updatedDoc = {
          id: updated._id.toString(),
          version: updated.version,
          status: updated.status,
        };
      });
    } finally {
      await dbSession.endSession();
    }

    triggerIsrRevalidation(['/']);
    return updatedDoc!;
  }

  async deleteItem(params: {
    id: string;
    actorId: string;
    actorRole: string;
    ip: string;
  }) {
    const dbSession = await mongoose.startSession();
    try {
      await dbSession.withTransaction(async () => {
        const existing = await CmsItem.findById(params.id).session(dbSession);
        if (!existing) {
          throw new AppError(404, 'NOT_FOUND', 'CMS item not found');
        }

        await CmsItem.deleteOne({ _id: existing._id }, { session: dbSession });

        await AuditLog.create(
          [
            {
              actorId: new mongoose.Types.ObjectId(params.actorId),
              role: params.actorRole,
              action: 'DELETE_CMS_ITEM',
              entityType: existing.entityType,
              entityId: existing._id.toString(),
              diffSummary: `Deleted slug=${existing.slug}`,
              ip: params.ip,
            },
          ],
          { session: dbSession },
        );
      });
    } finally {
      await dbSession.endSession();
    }

    triggerIsrRevalidation(['/']);
    return { deleted: true };
  }

  async updateSiteSettings(params: {
    payload: Record<string, unknown>;
    actorId: string;
    actorRole: string;
    ip: string;
  }) {
    const dbSession = await mongoose.startSession();
    let updatedSettings: unknown = null;

    try {
      await dbSession.withTransaction(async () => {
        updatedSettings = await SiteSettings.findOneAndUpdate(
          { key: 'global' },
          {
            $set: {
              ...params.payload,
              updatedBy: new mongoose.Types.ObjectId(params.actorId),
            },
          },
          { upsert: true, new: true, session: dbSession },
        ).lean();

        await AuditLog.create(
          [
            {
              actorId: new mongoose.Types.ObjectId(params.actorId),
              role: params.actorRole,
              action: 'UPDATE_SITE_SETTINGS',
              entityType: 'SiteSettings',
              entityId: 'global',
              diffSummary: 'Updated global site & SEO settings',
              ip: params.ip,
            },
          ],
          { session: dbSession },
        );
      });
    } finally {
      await dbSession.endSession();
    }

    triggerIsrRevalidation(['/']);
    return updatedSettings;
  }
}

export const cmsService = new CmsService();
