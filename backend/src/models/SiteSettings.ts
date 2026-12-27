import { Document, Schema, Types, model } from 'mongoose';
import { BilingualText, OptionalBilingualTextSchema } from './shared';

export interface NavLinkConfig {
  label: BilingualText;
  href: string;
  visible?: boolean;
}

export interface ISiteSettings extends Document {
  key: string;
  heroTitle: BilingualText;
  heroSubtitle: BilingualText;
  whatsappUrl: string;
  calendlyUrl: string;
  contactEmail: string;
  socialLinks: {
    facebook?: string;
    linkedin?: string;
    github?: string;
  };
  defaultSeo: {
    metaTitle?: BilingualText;
    metaDescription?: BilingualText;
  };
  header?: {
    brandName?: string;
    logoBadge?: string;
    logoUrl?: string;
    navLinks?: NavLinkConfig[];
    ctaLabel?: BilingualText;
    ctaHref?: string;
  };
  footer?: {
    tagline?: BilingualText;
    copyrightText?: BilingualText;
    companyLinks?: NavLinkConfig[];
    legalLinks?: NavLinkConfig[];
  };
  updatedBy?: Types.ObjectId;
  updatedAt: Date;
}

const NavLinkSchema = new Schema<NavLinkConfig>(
  {
    label: { type: OptionalBilingualTextSchema, default: () => ({ en: '', bn: '' }) },
    href: { type: String, required: true, trim: true },
    visible: { type: Boolean, default: true },
  },
  { _id: false },
);

const SiteSettingsSchema = new Schema<ISiteSettings>(
  {
    key: { type: String, default: 'global', unique: true },
    heroTitle: { type: OptionalBilingualTextSchema, default: () => ({ en: '', bn: '' }) },
    heroSubtitle: { type: OptionalBilingualTextSchema, default: () => ({ en: '', bn: '' }) },
    whatsappUrl: { type: String, default: '', trim: true },
    calendlyUrl: { type: String, default: '', trim: true },
    contactEmail: { type: String, default: '', trim: true, lowercase: true },
    socialLinks: {
      facebook: { type: String, default: '', trim: true },
      linkedin: { type: String, default: '', trim: true },
      github: { type: String, default: '', trim: true },
    },
    defaultSeo: {
      metaTitle: OptionalBilingualTextSchema,
      metaDescription: OptionalBilingualTextSchema,
    },
    header: {
      brandName: { type: String, default: 'Code Forest IT', trim: true },
      logoBadge: { type: String, default: 'CF', trim: true },
      logoUrl: { type: String, default: '', trim: true },
      navLinks: { type: [NavLinkSchema], default: [] },
      ctaLabel: { type: OptionalBilingualTextSchema, default: () => ({ en: '', bn: '' }) },
      ctaHref: { type: String, default: '/contact', trim: true },
    },
    footer: {
      tagline: { type: OptionalBilingualTextSchema, default: () => ({ en: '', bn: '' }) },
      copyrightText: { type: OptionalBilingualTextSchema, default: () => ({ en: '', bn: '' }) },
      companyLinks: { type: [NavLinkSchema], default: [] },
      legalLinks: { type: [NavLinkSchema], default: [] },
    },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: { createdAt: false, updatedAt: true } },
);

export const SiteSettings = model<ISiteSettings>('SiteSettings', SiteSettingsSchema);
