import { Document, Schema, Types, model } from 'mongoose';
import { BilingualText, OptionalBilingualTextSchema } from './shared';

export interface IMediaAsset extends Document {
  url: string;
  publicId: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  sizeBytes: number;
  altText?: BilingualText;
  uploadedBy: Types.ObjectId;
  createdAt: Date;
}

const MediaAssetSchema = new Schema<IMediaAsset>(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, required: true, unique: true, trim: true },
    mimeType: {
      type: String,
      required: true,
      enum: ['image/jpeg', 'image/png', 'image/webp'],
    },
    sizeBytes: {
      type: Number,
      required: true,
      min: 1,
      max: 5242880, // 5 MB
    },
    altText: { type: OptionalBilingualTextSchema },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const MediaAsset = model<IMediaAsset>('MediaAsset', MediaAssetSchema);
