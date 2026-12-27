# System Architecture Blueprint: Code Forest IT (Phase 1)

**Based on:** `prd.md`  
**Architecture Style:** Layered Monolith Backend + SSR/ISR Frontend  
**Core Stack:** Next.js (Frontend) · Express.js (Backend) · MongoDB Atlas (Database)  
**Status:** Draft for Review & Finalization

---

## 1. High-Level System Architecture

```mermaid
flowchart LR
    U["Visitors (BD & Global)"] -->|"HTTPS (EN/BN, BDT/USD)"| NX["Next.js App Router (SSR / ISR / Client UI)"]
    A["Admin Team (Super Admin, Editor, Sales)"] -->|"HTTPS (/admin)"| NX

    NX -->|"REST API (/api/v1/*)"| EX["Express.js Layered Monolith"]

    subgraph EX_LAYERS["Express.js Layered Monolith"]
        direction TB
        MW["Middlewares (Auth, RBAC, Rate-Limit, IP-Block, Zod)"]
        CT["Controllers (HTTP Request/Response)"]
        SV["Services (CMS, Mini-CRM, Security, Auth, Notif)"]
        RP["Repositories / Mongoose Models"]
        MW --> CT --> SV --> RP
    end

    RP -->|"Mongoose ODM (Replica Set / Transactions)"| DB[("MongoDB Atlas")]

    SV -->|"Media Upload"| MED["Cloudinary / Cloudflare R2"]
    SV -->|"Transactional Email"| EM["Resend / SMTP"]
    SV -->|"Admin Alerts"| TG["Telegram / Slack / Email"]
    SV -->|"Traffic Stats API"| AN["Umami / Plausible / GA4"]
    CAL["Calendly"] -->|"Signed Webhook"| EX
    CF["Cloudflare Turnstile"] -->|"Token Verify"| EX
```

---

## 2. Frontend Architecture (Next.js App Router)

* **Routing & Localization (`next-intl`):**
  * Public routes under `/[locale]/...` (`en` and `bn`) for SEO-friendly SSR/ISR across all 9 required pages (Home, Services, SaaS Hub, SaaS Landing Pages, Portfolio/Case Studies, Pricing, About, Contact/Book a Demo, Blog, Legal & Support).
  * Admin Control Center under `/admin/...` (client-authenticated, `noindex`, protected by Next.js middleware + Express session verification).
* **Dual-Currency State (BDT ৳ / USD $):**
  * Stored in a cookie (`cf_currency=BDT|USD`) + React Context so SSR renders the right currency without layout flicker, and form inputs remain intact when switching currency or language.
* **On-Demand ISR Revalidation:**
  * Express `CmsService` triggers `POST /api/revalidate` (authenticated with a shared secret) on Next.js whenever a CMS item or `site_settings` is published, updated, or hidden, ensuring immediate public site updates without code deployment.
* **Third-Party Embeds & Fallbacks:**
  * **Calendly Embed** on `/contact` with strict CSP `frame-src` whitelisting.
  * **Interactive Clickable Prototype** modal/iframe on SaaS pages with a fallback image gallery + *"Open in New Tab"* button on load timeout.
  * **Floating `wa.me` Button** firing a lightweight `POST /api/v1/public/events` click log (`navigator.sendBeacon` / non-blocking fetch) before opening WhatsApp.

---

## 3. Backend Architecture (Express.js Layered Monolith)

A single Express.js codebase organized into strict, unidirectional layers so business logic stays decoupled from HTTP and database details:

```text
src/
├── config/          # Env validation (Zod), DB connection, CORS, CSP, logger
├── middlewares/     # Auth (JWT cookie), RBAC guard, IP-block check, rate-limiter, Zod validator, error handler
├── routes/          # /api/v1/public/*, /api/v1/auth/*, /api/v1/admin/*, /api/v1/webhooks/*
├── controllers/     # Parse HTTP req/res, call services, return standard JSON envelope
├── services/        # Business logic: auth, cms, crm, security, analytics, media, notification
├── repositories/    # Mongoose data-access queries & atomic transactions
├── models/          # Mongoose schemas & indexes
├── validators/      # Shared Zod schemas (forms, CMS slugs, BDT/USD, CIDR, phone)
└── utils/           # Sanitizer (DOMPurify/sanitize-html), token helpers, idempotency
```

### Layer Rules
1. **Routes → Middlewares → Controllers:** Handle routing, authentication, RBAC (`requireRole`), rate-limiting, and Zod input validation.
2. **Controllers → Services:** Controllers contain zero business logic; they pass validated DTOs to Services.
3. **Services → Repositories/Models:** Services enforce business rules (e.g., self-IP block safeguard, last Super Admin protection, atomic lead + audit transactions, non-blocking email fallback).
4. **Repositories → MongoDB Atlas:** Encapsulate Mongoose queries, pagination, and projections.

---

## 4. MongoDB Atlas Data Model (Core Collections)

* **`users`:** `name`, `email` (unique), `passwordHash` (Argon2/bcrypt), `role` (`super_admin` | `content_editor` | `sales_rep`), `status` (`invited` | `active` | `suspended`), `inviteTokenHash`, `resetTokenHash`, `lastLoginAt`.
* **`sessions`:** `userId`, `refreshTokenHash`, `ip`, `userAgent`, `expiresAt` (TTL index), `revokedAt` — enables **Active Session Management** and remote logout.
* **`cms_items` (or modular collections: `services`, `saas_products`, `case_studies`, `pricing_packages`, `blog_posts`, `testimonials`, `faqs`, `legal_pages`):**
  * Bilingual fields (`title: { en, bn }`, `summary: { en, bn }`, `body: { en, bn }`), `slug` (unique per `entityType`), `status` (`draft` | `published` | `hidden`), `pricing: { bdt, usd, billingCycle, isStartingFrom }`, `saasMeta`, `roiMetrics`, `coverImageId`, `galleryImageIds`, `seo: { metaTitle: { en, bn }, metaDescription: { en, bn } }`, `version` (optimistic locking), `publishedAt`.
* **`site_settings`:** Singleton doc for hero banners, contact details, `wa.me` link, social links, and global SEO defaults (EN/BN).
* **`media_assets`:** `url`, `publicId`, `mimeType`, `sizeBytes`, `altText`, `uploadedBy`.
* **`leads` (Mini-CRM):** `referenceId`, `type` (`service_quote` | `calendly_booking` | `support` | `whatsapp_manual`), `market` (`BD` | `Foreign`), `name`, `email`, `phone`, `serviceType`, `budgetRange`, `timeline`, `message`, `source`, `locale`, `pipelineStatus` (`new` | `contacted` | `proposal_sent` | `won` | `lost` | `open` | `in_progress` | `resolved`), `externalEventId` (unique sparse index for Calendly idempotency), `scheduledAt`, `possibleDuplicateOf`, `notes: [{ text, authorId, createdAt }]`, `assignedTo` (starts `null` for manual claim or Super Admin assignment).
* **`click_events`:** Lightweight counters for `wa_click`, `saas_demo_click`, and `cta_click` with `targetId`, `locale`, `createdAt`.
* **`security_events` & `blocked_ips`:** Failed logins, blocked spam/bot attempts, suspicious IPs, and IP block rules (`cidrOrIp`, `reason`, `expiresAt`, `createdBy`).
* **`audit_logs`:** Append-only collection (`actorId`, `role`, `action`, `entityType`, `entityId`, `diffSummary`, `ip`, `createdAt`). No update/delete endpoints exposed.
* **`email_outbox`:** Non-blocking email retry queue (`to`, `subject`, `html`, `status`, `attempts`, `lastError`, `relatedLeadId`, `nextRetryAt`).

---

## 5. Recommended Approaches for API, Auth & Services (For Your Review)

Before finalizing `architecture.md`, here are the recommended engineering approaches for each core area:

### A. API Design Approach
* **Versioned REST API (`/api/v1`):**
  * `/api/v1/public/*` — Cached/fast read endpoints (`status: 'published'` only) + rate-limited form submission & click-tracking endpoints.
  * `/api/v1/admin/*` — Protected by Auth + RBAC + CSRF + IP-check middlewares.
  * `/api/v1/webhooks/calendly` — Verified via Calendly webhook signing secret + idempotency key (`externalEventId`).
* **Standardized Response Envelope:** `{ success: boolean, data?: T, error?: { code, message, details? } }` with Zod schema validation on every request body/query.

### B. Auth & RBAC Approach
* **Recommended:** **Short-lived JWT Access Token (15m) + DB-backed Refresh Token (7d)** stored in **`HttpOnly`, `Secure`, `SameSite=Lax`** cookies.
  * *Why better than stateless-only JWT?* Because `prd.md` requires **Active Session Management** and instant session revocation in the Security Dashboard. Storing refresh sessions in MongoDB lets you view active devices/IPs and kill any session immediately.
* **Password & Token Security:** **Argon2id** (or bcrypt cost 12) for passwords, SHA-256 hashing for stored refresh/invite/reset tokens, and **5-attempt login rate limit + temporary account/IP lockout**.
* **IP-Block Middleware Scope:** Enforced on `/api/v1/auth/*`, `/api/v1/admin/*`, and public `POST` submission routes (never blocking public `GET` pages, protecting shared Bangladesh ISP NAT users).
* **RBAC Guard:** Express middleware `requireRole('super_admin', 'content_editor')` on every admin route, plus `403 Forbidden` responses as defined in the `prd.md` matrix.

### C. Supporting Services Approach
1. **Media Storage:** **Cloudinary** or **Cloudflare R2** (via backend upload endpoint) — keeps Express stateless for **cPanel Shared Hosting** and automatically optimizes images (WebP) for Bangladesh 4G performance (`LCP < 2.5s`).
2. **Email & Admin Alerts:** **Resend** (or Nodemailer + SMTP) wrapped in a **non-blocking service** (saves lead to MongoDB first, sends confirmation email + Telegram/Email admin alert asynchronously; retries via `email_outbox` + cPanel Cron endpoint `/api/v1/internal/cron/email-outbox`).
3. **Analytics Service:** **Umami** (self-hosted or cloud) or **Plausible / GA4 API** fetched by an Express `AnalyticsService` with a 5-minute cache and graceful fallback banner if the API times out.
4. **Bot & Spam Defense:** **Cloudflare Turnstile** (free, privacy-friendly, low friction) + hidden honeypot field + `express-rate-limit` on all public POST routes (with `app.set('trust proxy', 1)` for cPanel Apache/Nginx Passenger).
5. **Rich Text Sanitization:** `sanitize-html` (or DOMPurify) on the backend before saving/serving CMS blog & case study content to prevent Stored XSS.

---

## 6. Deployment Architecture (cPanel Shared Hosting + GitHub)

* **Monorepo Layout:** `backend/` (`api.yourdomain.com`) and `frontend/` (`yourdomain.com`) in one GitHub repository, each with a Phusion Passenger `server.js` entrypoint (`process.env.PORT`).
* **Subdomain Auth Cookies:** `COOKIE_DOMAIN=.yourdomain.com` in production with `HttpOnly`, `Secure`, `SameSite=Lax`.
* **Automated GitHub Deployment:** Supports `.cpanel.yml` (cPanel Git™ Version Control) or GitHub Actions CI/CD build + SFTP/rsync deploy (see `deployment-cpanel.md`).
