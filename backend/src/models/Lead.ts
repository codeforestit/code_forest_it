import { Document, Schema, Types, model } from 'mongoose';

export type LeadType =
  | 'service_quote'
  | 'discovery_booking'
  | 'calendly_booking'
  | 'support'
  | 'whatsapp_manual';
export type LeadMarket = 'BD' | 'Foreign';
export type PipelineStatus =
  | 'new'
  | 'contacted'
  | 'proposal_sent'
  | 'won'
  | 'lost'
  | 'open'
  | 'in_progress'
  | 'resolved';

export interface ILeadNote {
  text: string;
  authorId: Types.ObjectId;
  createdAt: Date;
}

export interface ILead extends Document {
  referenceId: string;
  type: LeadType;
  market: LeadMarket;
  name: string;
  email?: string;
  phone?: string;
  serviceType?: string;
  budgetRange?: string;
  timeline?: string;
  message?: string;
  source: string;
  locale: 'en' | 'bn';
  pipelineStatus: PipelineStatus;
  externalEventId?: string;
  scheduledAt: Date | null;
  booking?: {
    date?: string;
    slot?: string;
    timezone?: string;
    platform?: string;
  };
  possibleDuplicateOf: Types.ObjectId | null;
  assignedTo: Types.ObjectId | null;
  notes: ILeadNote[];
  createdAt: Date;
  updatedAt: Date;
}

const LeadSchema = new Schema<ILead>(
  {
    referenceId: { type: String, required: true, unique: true, trim: true },
    type: {
      type: String,
      required: true,
      enum: ['service_quote', 'discovery_booking', 'calendly_booking', 'support', 'whatsapp_manual'],
    },
    market: { type: String, required: true, enum: ['BD', 'Foreign'] },
    name: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true },
    phone: {
      type: String,
      trim: true,
      match: /^(?:(?:\+?88)?01[3-9]\d{8}|\+[1-9]\d{6,14})$/,
    },
    serviceType: { type: String, trim: true },
    budgetRange: { type: String, trim: true },
    timeline: { type: String, trim: true },
    message: { type: String, trim: true },
    source: { type: String, default: 'website_form', trim: true },
    locale: { type: String, enum: ['en', 'bn'], default: 'en' },
    pipelineStatus: {
      type: String,
      enum: ['new', 'contacted', 'proposal_sent', 'won', 'lost', 'open', 'in_progress', 'resolved'],
      default: 'new',
    },
    externalEventId: { type: String, default: undefined },
    scheduledAt: { type: Date, default: null },
    booking: {
      date: { type: String, trim: true },
      slot: { type: String, trim: true },
      timezone: { type: String, trim: true },
      platform: { type: String, trim: true },
    },
    possibleDuplicateOf: { type: Schema.Types.ObjectId, ref: 'Lead', default: null },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    notes: [
      {
        text: { type: String, required: true, trim: true },
        authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

LeadSchema.index({ externalEventId: 1 }, { unique: true, sparse: true });
LeadSchema.index({ pipelineStatus: 1, market: 1, createdAt: -1 });
LeadSchema.index({ email: 1 }, { sparse: true });
LeadSchema.index({ phone: 1 }, { sparse: true });

LeadSchema.pre('validate', function (next) {
  if (!this.email && !this.phone) {
    return next(new Error('At least one contact method (email or phone) is required.'));
  }
  next();
});

export const Lead = model<ILead>('Lead', LeadSchema);
