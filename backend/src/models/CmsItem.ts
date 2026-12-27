import { Document, Schema, Types, model } from 'mongoose';
import {
  BilingualText,
  BilingualTextSchema,
  OptionalBilingualTextSchema,
} from './shared';

export type CmsEntityType =
  | 'service'
  | 'package'
  | 'saas_product'
  | 'case_study'
  | 'pricing_tier'
  | 'blog_post'
  | 'testimonial'
  | 'faq'
  | 'legal_page';

export type CmsStatus = 'draft' | 'published' | 'hidden';
export type BillingCycle = 'one_time' | 'monthly' | 'yearly' | null;

export interface ICmsItem extends Document {
  entityType: CmsEntityType;
  slug: string;
  status: CmsStatus;
  title: BilingualText;
  summary?: BilingualText;
  body?: BilingualText;
  pricing?: {
    bdt?: number;
    usd?: number;
    billingCycle?: BillingCycle;
    isStartingFrom?: boolean;
  };
  saasMeta?: {
    prototypeUrl?: string;
    androidPreviewUrl?: string;
    iosPreviewUrl?: string;
    webPreviewUrl?: string;
  };
  roiMetrics?: Array<{
    label: BilingualText;
    value: string;
  }>;
  coverImageId: Types.ObjectId | null;
  galleryImageIds: Types.ObjectId[];
  seo?: {
    metaTitle?: BilingualText;
    metaDescription?: BilingualText;
  };
  sortOrder: number;
  publishedAt: Date | null;
  updatedBy?: Types.ObjectId;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const CmsItemSchema = new Schema<ICmsItem>(
  {
    entityType: {
      type: String,
      required: true,
      enum: [
        'service',
        'package',
        'saas_product',
        'case_study',
        'pricing_tier',
        'blog_post',
        'testimonial',
        'faq',
        'legal_page',
      ],
    },
    slug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'hidden'],
      default: 'draft',
    },
    title: { type: BilingualTextSchema, required: true },
    summary: { type: OptionalBilingualTextSchema },
    body: { type: OptionalBilingualTextSchema },
    pricing: {
      bdt: { type: Number, min: 0 },
      usd: { type: Number, min: 0 },
      billingCycle: {
        type: String,
        enum: ['one_time', 'monthly', 'yearly', null],
        default: null,
      },
      isStartingFrom: { type: Boolean, default: false },
    },
    saasMeta: {
      prototypeUrl: { type: String, trim: true },
      androidPreviewUrl: { type: String, trim: true },
      iosPreviewUrl: { type: String, trim: true },
      webPreviewUrl: { type: String, trim: true },
    },
    roiMetrics: [
      {
        label: OptionalBilingualTextSchema,
        value: { type: String, trim: true },
      },
    ],
    coverImageId: { type: Schema.Types.ObjectId, ref: 'MediaAsset', default: null },
    galleryImageIds: [{ type: Schema.Types.ObjectId, ref: 'MediaAsset' }],
    seo: {
      metaTitle: OptionalBilingualTextSchema,
      metaDescription: OptionalBilingualTextSchema,
    },
    sortOrder: { type: Number, default: 0 },
    publishedAt: { type: Date, default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    version: { type: Number, default: 1 },
  },
  { timestamps: true },
);

CmsItemSchema.index({ entityType: 1, slug: 1 }, { unique: true });
CmsItemSchema.index({ entityType: 1, status: 1, sortOrder: 1, publishedAt: -1 });

export const CmsItem = model<ICmsItem>('CmsItem', CmsItemSchema);
