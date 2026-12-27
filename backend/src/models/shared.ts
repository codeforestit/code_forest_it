import { Schema } from 'mongoose';

export interface BilingualText {
  en: string;
  bn: string;
}

export const BilingualTextSchema = new Schema<BilingualText>(
  {
    en: { type: String, required: true, trim: true },
    bn: { type: String, default: '', trim: true },
  },
  { _id: false },
);

export const OptionalBilingualTextSchema = new Schema<BilingualText>(
  {
    en: { type: String, default: '', trim: true },
    bn: { type: String, default: '', trim: true },
  },
  { _id: false },
);
