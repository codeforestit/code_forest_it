# MongoDB Atlas Database Design: Code Forest IT (Phase 1)

**Based on:** `dfd.md` (`D1`–`D8`) & `architecture.md`  
**Database Engine:** MongoDB Atlas (Replica Set — supports ACID Multi-Document Transactions)  
**ODM:** Mongoose (TypeScript)

---

## 1. Collection List

| DFD Store | Collection Name | Purpose |
| :--- | :--- | :--- |
| `D1` | `cms_items` | Bilingual (`en`/`bn`) Services, Packages, SaaS Products, Case Studies, Pricing, Blog Posts, Testimonials, FAQs, and Legal Pages |
| `D1` | `site_settings` | Singleton global configuration (hero banners, contact details, `wa.me` link, social links, global SEO defaults) |
| `D2` | `media_assets` | Cloudinary / Cloudflare R2 uploaded image metadata (`url`, `publicId`, `mimeType`, `sizeBytes`) |
| `D3` | `leads` | Mini-CRM records (`service_quote`, `calendly_booking`, `support`, `whatsapp_manual`) + embedded follow-up notes |
| `D4` | `click_events` | Lightweight analytics counters for `wa_click`, `saas_demo_click`, and `cta_click` |
| `D5` | `users` | Admin team accounts (`super_admin`, `content_editor`, `sales_rep`) with invite/reset tokens |
| `D5` | `sessions` | Active DB-backed refresh token sessions (enables Active Session Management & remote revocation) |
| `D6` | `security_events` | Failed admin logins, bot/Turnstile rejections, invalid Calendly signatures |
| `D6` | `blocked_ips` | Active IPv4/IPv6/CIDR block rules with optional TTL expiration |
| `D7` | `audit_logs` | Append-only chronological log of all admin, CMS, CRM, and security actions |
| `D8` | `email_outbox` | Non-blocking email retry queue (ensures lead DB writes never fail if SMTP/Resend is down) |
| *Helper* | `counters` | Atomic sequence counter for concurrent `CF-YYYY-NNNN` lead reference IDs |

---

## 2. Schema

All detailed field-by-field collection schemas (`users`, `sessions`, `cms_items`, `site_settings`, `media_assets`, `leads`, `click_events`, `security_events`, `blocked_ips`, `audit_logs`, `email_outbox`, and `counters`) have been extracted to **`database-schema.md`** for modular reference.

---

## 3. Relationships (References vs. Embedding)

* **Embedded Documents (1-to-Few / Tightly Coupled):**
  * `leads.notes[]` — Embedded inside `leads` so the Unified Inbox loads a lead and its full follow-up history in a single read.
  * `cms_items.title`, `summary`, `body`, `seo` — Embedded `{ en, bn }` bilingual objects for single-query SSR/ISR rendering.
* **Normalized References (`ObjectId`):**
  * `sessions.userId → users._id` (1-to-Many: one admin can have multiple active device sessions).
  * `cms_items.coverImageId` & `galleryImageIds → media_assets._id` (Many-to-Many: reusable media library assets).
  * `cms_items.updatedBy`, `site_settings.updatedBy`, `media_assets.uploadedBy`, `blocked_ips.createdBy → users._id` (Many-to-One: admin ownership & traceability).
  * `leads.assignedTo → users._id` (Many-to-One: Sales Rep assignment).
  * `leads.possibleDuplicateOf → leads._id` (Self-reference for duplicate email/phone flagging).
  * `audit_logs.actorId → users._id` (Many-to-One: traceable admin actions).

---

## 4. Indexes

| Collection | Index Definition | Type | Purpose |
| :--- | :--- | :--- | :--- |
| `users` | `{ email: 1 }` | Unique | Fast login lookup & duplicate email prevention |
| `sessions` | `{ refreshTokenHash: 1 }` | Unique | O(1) refresh token validation |
| `sessions` | `{ userId: 1, revokedAt: 1 }` | Compound | Fast lookup of active sessions per admin user |
| `sessions` | `{ expiresAt: 1 }` | TTL (`expireAfterSeconds: 0`) | Auto-purge expired sessions |
| `cms_items` | `{ entityType: 1, slug: 1 }` | Compound Unique | Unique URL slugs per content type |
| `cms_items` | `{ entityType: 1, status: 1, sortOrder: 1, publishedAt: -1 }` | Compound | Fast public SSR queries (`status: 'published'`) |
| `media_assets` | `{ publicId: 1 }` | Unique | Prevent duplicate storage references |
| `leads` | `{ referenceId: 1 }` | Unique | Fast lookup by human-readable ref ID |
| `leads` | `{ externalEventId: 1 }` | Unique Sparse | Idempotency for Calendly webhooks |
| `leads` | `{ pipelineStatus: 1, market: 1, createdAt: -1 }` | Compound | Mini-CRM Unified Inbox filtering & sorting |
| `leads` | `{ email: 1 }` | Sparse | Fast duplicate email detection |
| `leads` | `{ phone: 1 }` | Sparse | Fast duplicate phone / WhatsApp lead lookup |
| `click_events` | `{ eventType: 1, createdAt: -1 }` | Compound | Dashboard KPI aggregation by date range |
| `security_events` | `{ ip: 1, createdAt: -1 }` | Compound | Security Dashboard threat filtering & IP lookup |
| `blocked_ips` | `{ cidrOrIp: 1 }` | Unique | Fast IP-block middleware lookup |
| `blocked_ips` | `{ expiresAt: 1 }` | TTL (`expireAfterSeconds: 0`) | Auto-expire temporary IP blocks |
| `audit_logs` | `{ createdAt: -1 }` | Descending | Recent admin activity feed & chronological audit |
| `email_outbox` | `{ status: 1, nextRetryAt: 1 }` | Compound | Efficient background worker query for pending email retries |

---

## 5. Validation Rules

* **Phone Numbers (`leads.phone`):** Regex supporting Bangladesh (`^(?:\+?88)?01[3-9]\d{8}$`) or international E.164 (`^\+[1-9]\d{6,14}$`).
* **Lead Contact Requirement:** At least one of `email` or `phone` must be provided on every `leads` document (enforced via Mongoose `pre('validate')` hook and Zod).
* **Reference ID Generation (`leads.referenceId`):** Generated concurrently using an atomic `counters` document (`findOneAndUpdate({ _id: 'lead_ref' }, { $inc: { seq: 1 } }, { upsert: true, new: true })`) formatted as `CF-YYYY-NNNN`.
* **URL Slugs (`cms_items.slug`):** `^[a-z0-9]+(?:-[a-z0-9]+)*$` (lowercase alphanumeric + hyphens).
* **Pricing (`cms_items.pricing`):** `bdt >= 0` and `usd >= 0` (explicit fixed numbers, never negative).
* **Media (`media_assets`):** `mimeType` in `['image/jpeg', 'image/png', 'image/webp']`, `sizeBytes <= 5242880` (5 MB).
* **IP / CIDR (`blocked_ips.cidrOrIp`):** Validated via Node `net.isIP()` / CIDR parser before insert; service layer rejects blocking the requesting Super Admin's own active IP.
* **Optimistic Locking (`cms_items.version`):** Updates must match `{ _id, version }` and increment `version` by 1 to prevent concurrent admin overwrites.

---

## 6. Aggregation Pipelines (Dashboard KPIs `P6`)

### A. Lead Pipeline & Market Breakdown (Last 30 Days)
```javascript
db.leads.aggregate([
  { $match: { createdAt: { $gte: thirtyDaysAgo } } },
  {
    $facet: {
      byStatus: [{ $group: { _id: "$pipelineStatus", count: { $sum: 1 } } }],
      byMarket: [{ $group: { _id: "$market", count: { $sum: 1 } } }],
      bySource: [{ $group: { _id: "$source", count: { $sum: 1 } } }, { $sort: { count: -1 } }]
    }
  }
]);
```

### B. Top-Clicked SaaS Demos & `wa.me` CTAs
```javascript
db.click_events.aggregate([
  { $match: { createdAt: { $gte: thirtyDaysAgo } } },
  { $group: { _id: { eventType: "$eventType", targetId: "$targetId" }, totalClicks: { $sum: 1 } } },
  { $sort: { totalClicks: -1 } },
  { $limit: 10 }
]);
```

---

## 7. Transactions (ACID Multi-Document)

MongoDB Atlas Replica Set transactions (`await session.withTransaction(...)`) are required for:
1. **Lead Creation + Outbox + Duplicate Check:** Insert `leads` document + insert `email_outbox` pending record atomically so no confirmation email is lost if the process restarts.
2. **Mini-CRM Status Update + Audit Log:** Update `leads.pipelineStatus` / push `leads.notes` + insert immutable `audit_logs` record atomically.
3. **Admin Role / Deletion Guard:** Check count of active `super_admin` users before demoting/suspending a user, then revoke their `sessions` + insert `audit_logs` atomically.

---

## 8. Sample Data

### `cms_items` (SaaS Product)
```json
{
  "_id": "6758a1b2c3d4e5f600000101",
  "entityType": "saas_product",
  "slug": "forest-pos-inventory",
  "status": "published",
  "title": { "en": "ForestPOS & Inventory", "bn": "ফরেস্ট পিওএস ও ইনভেন্টরি" },
  "summary": { "en": "Cut inventory leakage by 30% across Web, Android & iOS.", "bn": "ওয়েব, অ্যান্ড্রয়েড ও আইওএস-এ ৩০% ইনভেন্টরি লিকেজ কমান।" },
  "pricing": { "bdt": 1500, "usd": 19, "billingCycle": "monthly", "isStartingFrom": false },
  "saasMeta": { "prototypeUrl": "https://demo.codeforestit.com/pos", "androidPreviewUrl": "...", "iosPreviewUrl": "..." },
  "version": 1
}
```

### `leads` (Mini-CRM)
```json
{
  "_id": "6758a1b2c3d4e5f600000202",
  "referenceId": "CF-2026-0042",
  "type": "service_quote",
  "market": "BD",
  "name": "Tariqul Islam",
  "email": "tariq@example.com",
  "phone": "+8801711000000",
  "serviceType": "Productized E-Commerce",
  "budgetRange": "50,000 - 1,00,000 BDT",
  "pipelineStatus": "new",
  "notes": []
}
```

---

## 9. Mongoose Schemas (TypeScript Reference)

```typescript
import { Schema, model, Types } from 'mongoose';

const BilingualTextSchema = new Schema({
  en: { type: String, required: true, trim: true },
  bn: { type: String, default: '', trim: true },
}, { _id: false });

const OptionalBilingualTextSchema = new Schema({
  en: { type: String, default: '', trim: true },
  bn: { type: String, default: '', trim: true },
}, { _id: false });

const CmsItemSchema = new Schema({
  entityType: {
    type: String,
    required: true,
    enum: ['service', 'package', 'saas_product', 'case_study', 'pricing_tier', 'blog_post', 'testimonial', 'faq', 'legal_page'],
  },
  slug: { type: String, required: true, lowercase: true, match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ },
  status: { type: String, enum: ['draft', 'published', 'hidden'], default: 'draft' },
  title: { type: BilingualTextSchema, required: true },
  summary: { type: OptionalBilingualTextSchema },
  body: { type: OptionalBilingualTextSchema },
  pricing: {
    bdt: { type: Number, min: 0 },
    usd: { type: Number, min: 0 },
    billingCycle: { type: String, enum: ['one_time', 'monthly', 'yearly', null], default: null },
    isStartingFrom: { type: Boolean, default: false },
  },
  saasMeta: {
    prototypeUrl: { type: String, trim: true },
    androidPreviewUrl: { type: String, trim: true },
    iosPreviewUrl: { type: String, trim: true },
    webPreviewUrl: { type: String, trim: true },
  },
  roiMetrics: [{
    label: OptionalBilingualTextSchema,
    value: { type: String, trim: true },
  }],
  coverImageId: { type: Types.ObjectId, ref: 'MediaAsset', default: null },
  galleryImageIds: [{ type: Types.ObjectId, ref: 'MediaAsset' }],
  seo: { metaTitle: OptionalBilingualTextSchema, metaDescription: OptionalBilingualTextSchema },
  sortOrder: { type: Number, default: 0 },
  publishedAt: { type: Date, default: null },
  updatedBy: { type: Types.ObjectId, ref: 'User' },
  version: { type: Number, default: 1 },
}, { timestamps: true });

CmsItemSchema.index({ entityType: 1, slug: 1 }, { unique: true });
CmsItemSchema.index({ entityType: 1, status: 1, sortOrder: 1, publishedAt: -1 });

const LeadSchema = new Schema({
  referenceId: { type: String, required: true, unique: true },
  type: { type: String, required: true, enum: ['service_quote', 'calendly_booking', 'support', 'whatsapp_manual'] },
  market: { type: String, required: true, enum: ['BD', 'Foreign'] },
  name: { type: String, required: true, trim: true },
  email: { type: String, lowercase: true, trim: true },
  phone: { type: String, trim: true },
  serviceType: { type: String, trim: true },
  budgetRange: { type: String, trim: true },
  timeline: { type: String, trim: true },
  message: { type: String, trim: true },
  source: { type: String, default: 'website_form' },
  locale: { type: String, enum: ['en', 'bn'], default: 'en' },
  pipelineStatus: {
    type: String,
    enum: ['new', 'contacted', 'proposal_sent', 'won', 'lost', 'open', 'in_progress', 'resolved'],
    default: 'new',
  },
  externalEventId: { type: String, default: undefined },
  scheduledAt: { type: Date, default: null },
  possibleDuplicateOf: { type: Types.ObjectId, ref: 'Lead', default: null },
  assignedTo: { type: Types.ObjectId, ref: 'User', default: null },
  notes: [{
    text: { type: String, required: true },
    authorId: { type: Types.ObjectId, ref: 'User', required: true },
    createdAt: { type: Date, default: Date.now },
  }],
}, { timestamps: true });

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

export const CmsItem = model('CmsItem', CmsItemSchema);
export const Lead = model('Lead', LeadSchema);
```

---

## 10. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : "has active"
    USERS ||--o{ MEDIA_ASSETS : "uploads"
    USERS ||--o{ CMS_ITEMS : "updates"
    USERS ||--o{ SITE_SETTINGS : "updates"
    USERS ||--o{ LEADS : "assigned to"
    USERS ||--o{ BLOCKED_IPS : "blocks"
    USERS ||--o{ AUDIT_LOGS : "performs"

    MEDIA_ASSETS ||--o{ CMS_ITEMS : "cover / gallery"
    LEADS ||--o{ LEADS : "possibleDuplicateOf"
    LEADS ||--o{ EMAIL_OUTBOX : "queues confirmation"

    USERS {
        ObjectId _id PK
        string email UK
        string role
        string status
    }
    SESSIONS {
        ObjectId _id PK
        ObjectId userId FK
        string refreshTokenHash UK
        date expiresAt
    }
    CMS_ITEMS {
        ObjectId _id PK
        string entityType
        string slug
        string status
        object pricing
        number version
    }
    SITE_SETTINGS {
        ObjectId _id PK
        string key UK
        ObjectId updatedBy FK
    }
    MEDIA_ASSETS {
        ObjectId _id PK
        string publicId UK
        string url
        number sizeBytes
    }
    LEADS {
        ObjectId _id PK
        string referenceId UK
        string type
        string market
        string pipelineStatus
        string externalEventId UK
    }
    CLICK_EVENTS {
        ObjectId _id PK
        string eventType
        string targetId
        date createdAt
    }
    SECURITY_EVENTS {
        ObjectId _id PK
        string eventType
        string ip
        date createdAt
    }
    BLOCKED_IPS {
        ObjectId _id PK
        string cidrOrIp UK
        ObjectId createdBy FK
        date expiresAt
    }
    EMAIL_OUTBOX {
        ObjectId _id PK
        ObjectId relatedLeadId FK
        string status
        number attempts
    }
    AUDIT_LOGS {
        ObjectId _id PK
        ObjectId actorId FK
        string action
        string entityType
    }
    COUNTERS {
        string _id PK
        number seq
    }
```
