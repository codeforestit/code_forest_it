import { Document, Schema, model } from 'mongoose';

export type ClickEventType = 'wa_click' | 'saas_demo_click' | 'cta_click';

export interface IClickEvent extends Document {
  eventType: ClickEventType;
  targetId: string;
  locale: 'en' | 'bn';
  createdAt: Date;
}

const ClickEventSchema = new Schema<IClickEvent>(
  {
    eventType: {
      type: String,
      required: true,
      enum: ['wa_click', 'saas_demo_click', 'cta_click'],
    },
    targetId: { type: String, required: true, trim: true },
    locale: { type: String, enum: ['en', 'bn'], default: 'en' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

ClickEventSchema.index({ eventType: 1, createdAt: -1 });

export const ClickEvent = model<IClickEvent>('ClickEvent', ClickEventSchema);
