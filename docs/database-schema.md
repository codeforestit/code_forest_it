# Database Schema Specification: Code Forest IT (Phase 1)

**Based on:** `database.md` & `dfd.md` (`D1`–`D8`)  
**Database Engine:** MongoDB Atlas (Replica Set) · **ODM:** Mongoose (TypeScript)

---

## 1. `users` (`D5`)
* `_id`: `ObjectId`
* `name`: `String` (required)
* `email`: `String` (required, unique, lowercase, trimmed)
* `passwordHash`: `String` (Argon2id/bcrypt; nullable while `status: 'invited'`)
* `role`: `String` (enum: `'super_admin' | 'content_editor' | 'sales_rep'`, required)
* `status`: `String` (enum: `'invited' | 'active' | 'suspended'`, default `'invited'`)
* `inviteTokenHash`: `String` (SHA-256, nullable)
* `inviteExpiresAt`: `Date` (nullable)
* `resetTokenHash`: `String` (SHA-256, nullable)
* `resetExpiresAt`: `Date` (nullable)
* `failedLoginCount`: `Number` (default `0`)
* `lockedUntil`: `Date` (nullable)
* `lastLoginAt`: `Date` (nullable)
* `createdAt`, `updatedAt`: `Date`

## 2. `sessions` (`D5`)
* `_id`: `ObjectId`
* `userId`: `ObjectId` (ref: `'User'`, required)
* `refreshTokenHash`: `String` (SHA-256, required, unique)
* `ip`: `String` (required)
* `userAgent`: `String`
* `revokedAt`: `Date` (nullable)
* `expiresAt`: `Date` (required — TTL index)
* `createdAt`: `Date`

## 3. `cms_items` (`D1`)
* `_id`: `ObjectId`
* `entityType`: `String` (enum: `'service' | 'package' | 'saas_product' | 'case_study' | 'pricing_tier' | 'blog_post' | 'testimonial' | 'faq' | 'legal_page'`, required)
* `slug`: `String` (required, lowercase alphanumeric + hyphens)
* `status`: `String` (enum: `'draft' | 'published' | 'hidden'`, default `'draft'`)
* `title`: `{ en: String, bn: String }`
* `summary`: `{ en: String, bn: String }`
* `body`: `{ en: String, bn: String }` (sanitized HTML/Markdown)
* `pricing`: `{ bdt: Number, usd: Number, billingCycle: 'one_time' | 'monthly' | 'yearly' | null, isStartingFrom: Boolean }`
* `saasMeta`: `{ prototypeUrl: String, androidPreviewUrl: String, iosPreviewUrl: String, webPreviewUrl: String }` (for `saas_product`)
* `roiMetrics`: `[{ label: { en: String, bn: String }, value: String }]` (for `case_study`)
* `coverImageId`: `ObjectId` (ref: `'MediaAsset'`, nullable)
* `galleryImageIds`: `[ObjectId]` (ref: `'MediaAsset'`)
* `seo`: `{ metaTitle: { en: String, bn: String }, metaDescription: { en: String, bn: String } }`
* `sortOrder`: `Number` (default `0`)
* `publishedAt`: `Date` (nullable)
* `updatedBy`: `ObjectId` (ref: `'User'`)
* `version`: `Number` (default `1` — optimistic locking)
* `createdAt`, `updatedAt`: `Date`

## 4. `site_settings` (`D1`)
* `_id`: `ObjectId`
* `key`: `String` (default `'global'`, unique)
* `heroTitle`: `{ en: String, bn: String }`
* `heroSubtitle`: `{ en: String, bn: String }`
* `whatsappUrl`: `String` (e.g., `https://wa.me/8801XXXXXXXXX`)
* `calendlyUrl`: `String`
* `contactEmail`: `String`
* `socialLinks`: `{ facebook: String, linkedin: String, github: String }`
* `defaultSeo`: `{ metaTitle: { en: String, bn: String }, metaDescription: { en: String, bn: String } }`
* `updatedBy`: `ObjectId` (ref: `'User'`)
* `updatedAt`: `Date`

## 5. `media_assets` (`D2`)
* `_id`: `ObjectId`
* `url`: `String` (required)
* `publicId`: `String` (required, unique — Cloudinary/R2 key)
* `mimeType`: `String` (enum: `'image/jpeg' | 'image/png' | 'image/webp'`, required)
* `sizeBytes`: `Number` (required, max `5242880` = 5 MB)
* `altText`: `{ en: String, bn: String }`
* `uploadedBy`: `ObjectId` (ref: `'User'`, required)
* `createdAt`: `Date`

## 6. `leads` (`D3` — Mini-CRM)
* `_id`: `ObjectId`
* `referenceId`: `String` (required, unique, e.g., `CF-2026-0042`)
* `type`: `String` (enum: `'service_quote' | 'calendly_booking' | 'support' | 'whatsapp_manual'`, required)
* `market`: `String` (enum: `'BD' | 'Foreign'`, required)
* `name`: `String` (required)
* `email`: `String` (lowercase; at least `email` or `phone` required)
* `phone`: `String` (BD or E.164 format; at least `email` or `phone` required)
* `serviceType`: `String`
* `budgetRange`: `String`
* `timeline`: `String`
* `message`: `String`
* `source`: `String` (e.g., `'website_form' | 'calendly' | 'whatsapp' | 'google' | 'facebook'`)
* `locale`: `String` (enum: `'en' | 'bn'`, default `'en'`)
* `pipelineStatus`: `String` (enum: `'new' | 'contacted' | 'proposal_sent' | 'won' | 'lost' | 'open' | 'in_progress' | 'resolved'`, default `'new'`)
* `externalEventId`: `String` (nullable — Calendly event URI for idempotency)
* `scheduledAt`: `Date` (nullable — for Calendly bookings)
* `possibleDuplicateOf`: `ObjectId` (ref: `'Lead'`, nullable)
* `assignedTo`: `ObjectId` (ref: `'User'`, nullable)
* `notes`: `[{ text: String, authorId: ObjectId, createdAt: Date }]` (embedded)
* `createdAt`, `updatedAt`: `Date`

## 7. `click_events` (`D4`)
* `_id`: `ObjectId`
* `eventType`: `String` (enum: `'wa_click' | 'saas_demo_click' | 'cta_click'`, required)
* `targetId`: `String` (required)
* `locale`: `String` (enum: `'en' | 'bn'`, default `'en'`)
* `createdAt`: `Date`

## 8. `security_events` (`D6`)
* `_id`: `ObjectId`
* `eventType`: `String` (enum: `'failed_login' | 'bot_rejected' | 'invalid_webhook_sig' | 'rate_limited'`, required)
* `ip`: `String` (required)
* `userAgent`: `String`
* `emailAttempted`: `String`
* `details`: `String`
* `createdAt`: `Date`

## 9. `blocked_ips` (`D6`)
* `_id`: `ObjectId`
* `cidrOrIp`: `String` (required, unique)
* `reason`: `String` (required)
* `expiresAt`: `Date` (nullable — TTL index if temporary)
* `createdBy`: `ObjectId` (ref: `'User'`, required)
* `createdAt`: `Date`

## 10. `audit_logs` (`D7` — Append-Only)
* `_id`: `ObjectId`
* `actorId`: `ObjectId` (ref: `'User'`, required)
* `role`: `String` (required)
* `action`: `String` (required)
* `entityType`: `String` (required)
* `entityId`: `String` (required)
* `diffSummary`: `String`
* `ip`: `String`
* `createdAt`: `Date`

## 11. `email_outbox` (`D8`)
* `_id`: `ObjectId`
* `to`: `String` (required)
* `subject`: `String` (required)
* `html`: `String` (required)
* `status`: `String` (enum: `'pending' | 'sent' | 'failed'`, default `'pending'`)
* `attempts`: `Number` (default `0`)
* `lastError`: `String`
* `relatedLeadId`: `ObjectId` (ref: `'Lead'`)
* `nextRetryAt`: `Date`
* `createdAt`: `Date`

## 12. `counters` (Atomic Sequence Helper)
* `_id`: `String` (e.g., `'lead_ref'`)
* `seq`: `Number` (default `0` — incremented atomically for `CF-YYYY-NNNN` `referenceId` generation)
