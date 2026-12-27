import mongoose from 'mongoose';
import { AuditLog } from '../models/AuditLog';
import { Lead, LeadMarket, LeadType, PipelineStatus } from '../models/Lead';
import { AppError } from '../utils/AppError';
import { generateLeadReferenceId } from '../utils/referenceId';

export class LeadService {
  async listLeads(query: {
    market?: LeadMarket;
    pipelineStatus?: PipelineStatus;
    type?: LeadType;
    search?: string;
    page: number;
    limit: number;
  }) {
    const filter: Record<string, unknown> = {};
    if (query.market) filter.market = query.market;
    if (query.pipelineStatus) filter.pipelineStatus = query.pipelineStatus;
    if (query.type) filter.type = query.type;

    if (query.search) {
      const regex = new RegExp(query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { name: regex },
        { email: regex },
        { phone: regex },
        { referenceId: regex },
        { serviceType: regex },
      ];
    }

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      Lead.find(filter)
        .populate('assignedTo', 'name email role')
        .populate('possibleDuplicateOf', 'referenceId name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      Lead.countDocuments(filter),
    ]);

    return {
      items,
      meta: { page: query.page, limit: query.limit, total },
    };
  }

  async getLeadById(id: string) {
    const lead = await Lead.findById(id)
      .populate('assignedTo', 'name email role')
      .populate('possibleDuplicateOf', 'referenceId name email phone')
      .populate('notes.authorId', 'name email role')
      .lean();

    if (!lead) {
      throw new AppError(404, 'NOT_FOUND', 'Lead not found');
    }
    return lead;
  }

  async createManualLead(params: {
    market: LeadMarket;
    name: string;
    email?: string;
    phone?: string;
    serviceType?: string;
    budgetRange?: string;
    timeline?: string;
    message?: string;
    locale: 'en' | 'bn';
    actorId: string;
    actorRole: string;
    ip: string;
  }) {
    const cleanEmail = params.email?.trim() || undefined;
    const cleanPhone = params.phone?.trim() || undefined;
    const dbSession = await mongoose.startSession();
    let createdResult: { id: string; referenceId: string } | null = null;

    try {
      await dbSession.withTransaction(async () => {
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

        const referenceId = await generateLeadReferenceId(dbSession);

        const [created] = await Lead.create(
          [
            {
              referenceId,
              type: 'whatsapp_manual',
              market: params.market,
              name: params.name,
              email: cleanEmail,
              phone: cleanPhone,
              serviceType: params.serviceType,
              budgetRange: params.budgetRange,
              timeline: params.timeline,
              message: params.message,
              source: 'whatsapp',
              locale: params.locale,
              pipelineStatus: 'new',
              possibleDuplicateOf: existingLead?._id ?? null,
              assignedTo: new mongoose.Types.ObjectId(params.actorId),
            },
          ],
          { session: dbSession },
        );

        await AuditLog.create(
          [
            {
              actorId: new mongoose.Types.ObjectId(params.actorId),
              role: params.actorRole,
              action: 'CREATE_MANUAL_LEAD',
              entityType: 'Lead',
              entityId: created._id.toString(),
              diffSummary: `Created manual WhatsApp lead ${referenceId}`,
              ip: params.ip,
            },
          ],
          { session: dbSession },
        );

        createdResult = { id: created._id.toString(), referenceId };
      });
    } finally {
      await dbSession.endSession();
    }

    return createdResult!;
  }

  async updateLead(params: {
    id: string;
    pipelineStatus?: PipelineStatus;
    assignedTo?: string | null;
    actorId: string;
    actorRole: string;
    ip: string;
  }) {
    const dbSession = await mongoose.startSession();
    let updatedLead: { id: string; pipelineStatus: PipelineStatus; assignedTo: string | null } | null =
      null;

    try {
      await dbSession.withTransaction(async () => {
        const lead = await Lead.findById(params.id).session(dbSession);
        if (!lead) {
          throw new AppError(404, 'NOT_FOUND', 'Lead not found');
        }

        const changes: string[] = [];
        if (params.pipelineStatus && params.pipelineStatus !== lead.pipelineStatus) {
          changes.push(`status: ${lead.pipelineStatus} -> ${params.pipelineStatus}`);
          lead.pipelineStatus = params.pipelineStatus;
        }
        if (params.assignedTo !== undefined) {
          const nextAssignee = params.assignedTo
            ? new mongoose.Types.ObjectId(params.assignedTo)
            : null;
          changes.push(`assignedTo: ${params.assignedTo || 'unassigned'}`);
          lead.assignedTo = nextAssignee;
        }

        await lead.save({ session: dbSession });

        await AuditLog.create(
          [
            {
              actorId: new mongoose.Types.ObjectId(params.actorId),
              role: params.actorRole,
              action: 'UPDATE_LEAD',
              entityType: 'Lead',
              entityId: lead._id.toString(),
              diffSummary: changes.join(', ') || 'No changes',
              ip: params.ip,
            },
          ],
          { session: dbSession },
        );

        updatedLead = {
          id: lead._id.toString(),
          pipelineStatus: lead.pipelineStatus,
          assignedTo: lead.assignedTo ? lead.assignedTo.toString() : null,
        };
      });
    } finally {
      await dbSession.endSession();
    }

    return updatedLead!;
  }

  async addNote(params: {
    id: string;
    text: string;
    actorId: string;
    actorRole: string;
    ip: string;
  }) {
    const dbSession = await mongoose.startSession();
    let notesCount = 0;

    try {
      await dbSession.withTransaction(async () => {
        const lead = await Lead.findById(params.id).session(dbSession);
        if (!lead) {
          throw new AppError(404, 'NOT_FOUND', 'Lead not found');
        }

        lead.notes.push({
          text: params.text,
          authorId: new mongoose.Types.ObjectId(params.actorId),
          createdAt: new Date(),
        });

        await lead.save({ session: dbSession });
        notesCount = lead.notes.length;

        await AuditLog.create(
          [
            {
              actorId: new mongoose.Types.ObjectId(params.actorId),
              role: params.actorRole,
              action: 'ADD_LEAD_NOTE',
              entityType: 'Lead',
              entityId: lead._id.toString(),
              diffSummary: `Added follow-up note (#${notesCount})`,
              ip: params.ip,
            },
          ],
          { session: dbSession },
        );
      });
    } finally {
      await dbSession.endSession();
    }

    return { id: params.id, notesCount };
  }
}

export const leadService = new LeadService();
