# Step-by-Step Build Prompts: Code Forest IT (Backend-First)

**Reference Specs:** `prd.md` · `architecture.md` · `database.md` · `database-schema.md` · `api-spec.md`  
**Build Strategy:** Backend-First (Express.js Layered Monolith + MongoDB Atlas) → Frontend (Next.js App Router + Admin Control Center) → Integration & QA

> **How to use this file:** Run each prompt **one by one** in order. Do not skip steps—each prompt assumes the previous step is implemented and compiling cleanly.

---

## PART A: Backend (Express.js Layered Monolith + MongoDB Atlas)

### Step 1: Backend Project Initialization & Config Layer
```text
Initialize the `backend/` Express.js + TypeScript Layered Monolith project based on `architecture.md` Section 3.
1. Set up `package.json`, `tsconfig.json`, ESLint/Prettier, and the folder structure:
   `src/{config,middlewares,routes,controllers,services,repositories,models,validators,utils}`.
2. Implement `src/config/env.ts` using Zod to validate required environment variables (`PORT`, `NODE_ENV`, `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `FRONTEND_URL`, `REVALIDATE_SECRET`, `TURNSTILE_SECRET_KEY`, `CALENDLY_WEBHOOK_SECRET`, `CLOUDINARY_URL` or R2 keys, `RESEND_API_KEY`).
3. Implement `src/config/db.ts` to connect to MongoDB Atlas via Mongoose with graceful shutdown handling.
4. Add `GET /health` returning `{ success: true, data: { status: "ok", db: "connected" } }`.
5. Configure Express with `app.set('trust proxy', 1)` (required for cPanel Apache/Nginx Passenger real client IP), bind `process.env.PORT`, and create `backend/server.js` (`require('./dist/server.js')`) for cPanel Passenger startup.
Ensure `npm run build` / `tsc --noEmit` passes with zero errors.
```

### Step 2: Global Middlewares & Centralized Error Handling
```text
Implement the core Express middlewares in `backend/src/middlewares/` based on `api-spec.md` Section 1 & Section 7 and `architecture.md` Section 5:
1. `requestId.ts`: Attach a unique `requestId` to every request (`req.id`).
2. `errorHandler.ts`: Centralized error handler returning `{ success: false, error: { code, message, details?, requestId } }` matching the entire Error Code Catalog in `api-spec.md` Section 7 (`VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `IP_BLOCKED`, `VERSION_CONFLICT`, `DUPLICATE_SLUG`, `LAST_SUPER_ADMIN_GUARD`, `ACCOUNT_LOCKED`, `RATE_LIMITED`, etc.). Never expose stack traces when `NODE_ENV === 'production'`.
3. `validate.ts`: Reusable Zod request validation middleware for `body`, `query`, and `params`.
4. `rateLimiter.ts`: `express-rate-limit` presets for auth login (5 attempts), public POST forms, and general public routes.
5. Configure `helmet`, strict `cors` (allowing `FRONTEND_URL` with `credentials: true`), `cookie-parser`, and `express.json()` (preserving rawBody for Calendly webhook signature verification).
```

### Step 3: MongoDB Atlas Models & Indexes
```text
Create all 12 Mongoose models in `backend/src/models/` strictly matching `database-schema.md` and `database.md` (Sections 4, 5, and 9):
1. `User.ts`, `Session.ts`, `CmsItem.ts` (with `BilingualTextSchema` and `OptionalBilingualTextSchema`), `SiteSettings.ts`, `MediaAsset.ts`, `Lead.ts` (including `pre('validate')` requiring `email` or `phone`), `ClickEvent.ts`, `SecurityEvent.ts`, `BlockedIp.ts`, `AuditLog.ts`, `EmailOutbox.ts`, and `Counter.ts`.
2. Ensure every Unique, Compound, Sparse, and TTL index from `database.md` Section 4 is defined on the schemas (including `sessions.{userId, revokedAt}`, `security_events.{ip, createdAt}`, `email_outbox.{status, nextRetryAt}`, and `leads.{email}`, `leads.{phone}` sparse indexes).
3. Create a utility `src/utils/referenceId.ts` using `Counter` (`findOneAndUpdate` atomic increment) to generate `CF-YYYY-NNNN`.
```

### Step 4: Auth, DB-Backed Sessions, RBAC & User Management
```text
Implement Authentication, RBAC, and Admin User Management based on `architecture.md` Section 5B, `prd.md` Section 5, and `api-spec.md` Sections 2 & 5D:
1. `src/middlewares/auth.ts`: Verify `HttpOnly` JWT access cookie (`15m`), attach `req.user = { id, role, email }`.
2. `src/middlewares/rbac.ts`: `requireRole(...allowedRoles)` returning `403 FORBIDDEN` when role is unauthorized.
3. `src/middlewares/ipBlock.ts`: Check `BlockedIp` collection (supporting IPv4/IPv6/CIDR) on `/api/v1/auth/*`, `/api/v1/admin/*`, and public `POST` routes—never blocking public `GET` routes.
4. `src/services/auth.service.ts`:
   - `login`: Argon2id/bcrypt verify, 5-attempt lockout (`423 ACCOUNT_LOCKED`), log failed attempts to `SecurityEvent`, create `Session` (SHA-256 `refreshTokenHash`, `ip`, `userAgent`, 7d TTL), set `HttpOnly`, `Secure`, `SameSite=Lax` cookies.
   - `refresh`: Rotate refresh token and detect reuse.
   - `logout`, `me`, `acceptInvite`, `forgotPassword`, `resetPassword` (revokes all active sessions).
5. `src/services/user.service.ts` + routes `/api/v1/admin/users/*` (`super_admin` only): list users, invite `content_editor`/`sales_rep`, update role/status with **Last Super Admin Guard** (`409 LAST_SUPER_ADMIN_GUARD`) inside a MongoDB transaction + `AuditLog`.
```

### Step 5: Media Upload & Dynamic CMS + ISR Revalidation
```text
Implement Media Library and CMS endpoints based on `api-spec.md` Section 5B, `database.md`, and `architecture.md`:
1. `src/services/media.service.ts`: Upload via `multer` (memory storage, `<= 5 MB`, MIME `image/jpeg | image/png | image/webp`) to Cloudinary or Cloudflare R2, store metadata in `MediaAsset`, and support delete.
2. `src/services/cms.service.ts`:
   - Sanitize `body.en` & `body.bn` using `sanitize-html` (Stored XSS defense).
   - Enforce unique `{ entityType, slug }` (`409 DUPLICATE_SLUG`).
   - Enforce optimistic locking on `PATCH` using `{ _id, version }` (`409 VERSION_CONFLICT` + `$inc: { version: 1 }`).
   - Wrap CMS writes + `AuditLog` append in a MongoDB transaction.
   - Trigger non-blocking `POST ${FRONTEND_URL}/api/revalidate` with `REVALIDATE_SECRET` on publish/update/delete/site-settings change.
3. Mount routes `/api/v1/admin/cms/*`, `/api/v1/admin/site-settings`, and `/api/v1/admin/media/*` with RBAC (`super_admin`, `content_editor` for writes; `sales_rep` read-only on `GET /cms`, `403` on writes).
```

### Step 6: Public Website API & Click Tracking
```text
Implement `/api/v1/public/*` endpoints based on `api-spec.md` Section 3:
1. `GET /api/v1/public/site-settings`: Return global site settings.
2. `GET /api/v1/public/cms` & `GET /api/v1/public/cms/:entityType/:slug`: Strictly filter `status: 'published'`, apply English fallback when Bangla fields are empty, populate `coverImageId` / `galleryImageIds`, and support pagination.
3. `POST /api/v1/public/leads`:
   - Apply `ipBlockMiddleware`, rate-limiter, honeypot (`website_hp` must be empty), and Cloudflare Turnstile verification (`403 BOT_VERIFICATION_FAILED` + log to `SecurityEvent`).
   - Validate BD/E.164 phone and `email || phone` requirement via Zod.
   - Check for existing lead with same `email` or `phone` and set `possibleDuplicateOf` (never block submission).
   - Generate `referenceId` (`CF-YYYY-NNNN`) and save `Lead` + pending `EmailOutbox` record inside a MongoDB transaction.
4. `POST /api/v1/public/events`: Record `wa_click`, `saas_demo_click`, or `cta_click` into `ClickEvent` (`202 Accepted`).
```

### Step 7: Mini-CRM & Calendly Webhook Sync
```text
Implement Mini-CRM and Calendly Webhook endpoints based on `api-spec.md` Sections 4 & 5C:
1. `POST /api/v1/webhooks/calendly`:
   - Verify Calendly webhook signature using rawBody (`401 INVALID_WEBHOOK_SIGNATURE` + log to `SecurityEvent`).
   - Use `externalEventId` for idempotency on `invitee.created` and `invitee.canceled`; map custom Q&A or default `market`/`serviceType`, generate `referenceId`, and queue `EmailOutbox` notification inside a transaction.
2. `/api/v1/admin/leads/*` (`super_admin`, `sales_rep`; `403` for `content_editor`):
   - `GET /leads`: Filter by `market`, `pipelineStatus`, `type`, search text, and paginate.
   - `POST /leads`: Manual `wa.me` WhatsApp lead creation (`type: 'whatsapp_manual'`).
   - `GET /leads/:id`, `PATCH /leads/:id` (update `pipelineStatus`, `assignedTo` + atomic `AuditLog`), `POST /leads/:id/notes` (append follow-up note + atomic `AuditLog`).
```

### Step 8: Non-Blocking Email Outbox Worker & Admin Alerts
```text
Implement `src/services/notification.service.ts` and a lightweight background retry worker based on `architecture.md` Section 5C and `prd.md` Section 5:
1. Send localized (EN/BN) confirmation emails via Resend/SMTP using records in `EmailOutbox`.
2. Run a non-blocking interval worker (e.g., every 60s) that picks up `status: 'pending'` (and `nextRetryAt <= now`, `attempts < 5`) from `EmailOutbox`, sends via Resend/SMTP, and marks `sent` or increments `attempts` with exponential backoff.
3. Send real-time admin alerts (Email and/or Telegram webhook) on new leads, Calendly bookings, Support tickets, and critical security events (5+ failed logins / auto-IP blocks).
4. Expose `POST /api/v1/internal/cron/email-outbox` (protected by `x-cron-secret` header) so cPanel Cron Jobs can trigger `EmailOutbox` retries reliably even when Passenger sleeps idle processes.
```

### Step 9: Security Center, Audit Logs & Dashboard Analytics
```text
Implement Security Monitoring, Audit Logs, and Dashboard KPI/Analytics endpoints based on `api-spec.md` Sections 5A & 5D and `database.md` Section 6:
1. `/api/v1/admin/security/*` (`super_admin` only; `403` for others):
   - `GET /events`, `GET /sessions`, `DELETE /sessions/:id` (revoke session + `AuditLog`).
   - `GET /blocked-ips`, `POST /blocked-ips` (validate IPv4/IPv6/CIDR, reject blocking Super Admin's own active IP with `400 SELF_IP_BLOCK_FORBIDDEN` + `AuditLog`), `DELETE /blocked-ips/:id`.
2. `GET /api/v1/admin/audit-logs` (`super_admin` only): Read-only paginated endpoint. No update/delete endpoints exposed.
3. `GET /api/v1/admin/dashboard/kpis` (all admin roles): Run the MongoDB aggregation pipelines from `database.md` Section 6 (`leads` 30-day `$facet`, `click_events` top 10, `security_events` summary, and recent `audit_logs`).
4. `GET /api/v1/admin/analytics/traffic`: Fetch Umami/Plausible/GA4 stats with a 5-minute in-memory cache and graceful degraded fallback (`{ degraded: true, data: null }`) on timeout.
```

### Step 10: Backend Seed Script & Integration Tests
```text
Create a seed script and automated integration tests for the backend:
1. `src/scripts/seed.ts`: Idempotently create the initial `super_admin` user and default `site_settings` (`key: 'global'`).
2. Using Vitest/Jest + Supertest (and `mongodb-memory-server` or test Atlas URI), write integration tests covering:
   - RBAC enforcement (`403` for `content_editor` on `/admin/leads` and `/admin/security/*`, `403` for `sales_rep` on `POST /admin/cms`).
   - Optimistic locking `409 VERSION_CONFLICT` on `PATCH /admin/cms/:id`.
   - `POST /public/leads` validation (`email` or `phone` required, `referenceId` generated, duplicate flagging).
   - Calendly webhook signature check (`401`) & `externalEventId` idempotency.
   - `POST /admin/security/blocked-ips` self-IP safeguard (`400 SELF_IP_BLOCK_FORBIDDEN`).
```

---

## PART B: Frontend (Next.js App Router — Public Website + Admin Control Center)

### Step 11: Next.js Setup, Bilingual i18n (`en`/`bn`), Dual-Currency & ISR Revalidation
```text
Initialize the `frontend/` Next.js (App Router, TypeScript, Tailwind CSS) application based on `architecture.md` Section 2:
1. Configure `next-intl` with `/[locale]/...` routing (`en` and `bn`) and translation dictionaries for UI labels.
2. Implement dual-currency state (`cf_currency=BDT|USD` cookie + React Context) so SSR renders BDT (৳) or USD ($) without layout flicker and preserves form state when switching.
3. Build a typed API client (`src/lib/api.ts`) for public server fetches and authenticated admin requests (`credentials: 'include'`).
4. Implement `POST /api/revalidate` (verified by `REVALIDATE_SECRET`) to call `revalidatePath` / `revalidateTag` when Express CMS updates occur.
5. Configure `next.config` security headers (CSP whitelisting Calendly and prototype host in `frame-src`, `frame-ancestors 'none'` on `/admin`).
6. Create `frontend/server.js` (Next.js custom HTTP server binding `process.env.PORT`) for cPanel Phusion Passenger deployment.
```

### Step 12: Public Layout, Navigation, Floating WhatsApp & Error Pages
```text
Build the shared public layout in `frontend/src/app/[locale]/layout.tsx`:
1. Responsive Navbar with links to Home, Services, SaaS Products, Portfolio, Pricing, About, Blog, Contact/Book a Demo, plus **EN/BN Language Switcher** and **BDT/USD Currency Switcher**.
2. Footer with links to Legal & Support pages (Privacy Policy, Terms of Service, Refund/SLA Policy, Support & FAQ).
3. Floating direct `wa.me` WhatsApp button (triggers `navigator.sendBeacon` / non-blocking `POST /api/v1/public/events` with `wa_click` before opening WhatsApp).
4. Branded bilingual `not-found.tsx` (`404`) and `error.tsx` (`500`) pages.
```

### Step 13: Home Page, Services Page & About Us Page
```text
Implement the first set of public SSR/ISR pages in `frontend/src/app/[locale]/` based on `prd.md` Section 3A:
1. **Home Page (`/`):** ROI-driven Hero section (from `site_settings`), Services & SaaS Products overview, featured Case Studies, Client Testimonials, and primary CTAs (*"Book a Free Consultation"* / *"Explore SaaS Products"*).
2. **Services Page (`/services`):** Custom Software, Mobile App Development (Android/iOS), and Productized Service Packages with deliverables and starting prices formatted in active currency (`BDT`/`USD`).
3. **About Us Page (`/about`):** Company mission, ROI-first philosophy, core tech stack, development process, and credibility highlights.
```

### Step 14: SaaS Products Hub & Dedicated SaaS Landing Pages
```text
Implement the SaaS showcase pages based on `prd.md` Section 3A & Flow B:
1. **SaaS Products Hub (`/saas`):** Grid of all published `saas_product` items with Web/Android/iOS badges, key ROI highlights, pricing, and links to dedicated landing pages.
2. **Dedicated SaaS Landing Page (`/saas/[slug]`):**
   - Full feature breakdown, Web/Android/iOS screenshot gallery, and fixed Monthly/Yearly pricing in `BDT`/`USD`.
   - **"Try Live Demo"** button opening an **interactive clickable prototype** modal/iframe (fires `saas_demo_click` event) with a fallback preview gallery + *"Open in New Tab"* button if iframe loading fails.
   - **"Get Started" / "Request Onboarding"** CTA routing to `/contact?type=saas&product=<slug>` pre-filled.
```

### Step 15: Portfolio / Case Studies, Pricing & Blog / SEO
```text
Implement the remaining content pages based on `prd.md` Section 3A:
1. **Portfolio / Case Studies (`/portfolio` & `/portfolio/[slug]`):** Structured explicitly as **Problem → Solution → Business ROI** with `roiMetrics` badges and clean empty-state handling.
2. **Pricing / Packages (`/pricing`):** Transparent fixed-tier BDT/USD pricing for Productized Services and SaaS plans (monthly/yearly) + *"Request Custom Quote"* CTA.
3. **Blog / Resources (`/blog` & `/blog/[slug]`):** Bilingual blog listing and article reader rendering sanitized HTML, dynamic `generateMetadata` (EN/BN SEO titles & descriptions + `hreflang` tags), and `sitemap.ts`.
```

### Step 16: Contact / Book a Demo & Legal / Support Pages
```text
Implement the conversion and support pages based on `prd.md` Flows A & C:
1. **Contact / Book a Demo (`/contact`):**
   - Smart inquiry form (`name`, `email`, `phone`, `market`, `serviceType`, `budgetRange`, `timeline`, `message`) with Cloudflare Turnstile + hidden honeypot, preserving inputs on error and showing localized inline validation + confirmation `referenceId`.
   - Embedded **Calendly** widget for international discovery calls.
2. **Legal & Support Pages (`/legal/[slug]` & `/support`):**
   - CMS-driven Privacy Policy, Terms of Service, and Refund/SLA Policy.
   - Bilingual **FAQ Accordion** + **Support Contact Form** (`type: 'support'`, Turnstile-protected).
```

### Step 17: Admin Control Center Shell, Auth & Dashboard Overview
```text
Build the Admin Dashboard foundation in `frontend/src/app/admin/` (marked `noindex`) based on `prd.md` Sections 3B & 4D:
1. **Auth Pages (`/admin/login`, `/admin/accept-invite`, `/admin/forgot-password`, `/admin/reset-password`):** Handle login, rate-limit/lockout messages, and invite/reset flows.
2. **Role-Aware Admin Layout:** Fetch `/api/v1/auth/me`, redirect unauthenticated users to `/admin/login`, and render sidebar navigation filtered by role (`super_admin`, `content_editor`, `sales_rep`).
3. **Dashboard Overview (`/admin`):** KPI summary cards (visitors, new leads, SaaS demo clicks, threats), interactive trend charts, recent `audit_logs` feed, and a non-blocking warning banner if traffic analytics returns `degraded: true`.
```

### Step 18: Admin CMS, Media Library & Mini-CRM
```text
Implement the Admin CMS and Mini-CRM modules in `frontend/src/app/admin/`:
1. **CMS Manager (`/admin/cms` & `/admin/settings`):**
   - List/filter all `cms_items` (`draft`, `published`, `hidden`) across all entity types.
   - Bilingual EN/BN editor with SEO meta length indicators (`<= 60` / `<= 160`), BDT/USD pricing fields, private draft preview, and `409 VERSION_CONFLICT` prompt + unsaved-changes navigation guard.
   - **Media Library (`/admin/media`):** Drag-and-drop image upload (`<= 5 MB`), preview, and delete.
2. **Mini-CRM Unified Inbox (`/admin/leads`):**
   - Filter by `market` (`BD`/`Foreign`), `type` (`service_quote`/`calendly_booking`/`support`/`whatsapp_manual`), and `pipelineStatus`.
   - *"Create Lead Manually"* modal for `wa.me` leads, *"Possible Duplicate"* badge linking to `possibleDuplicateOf`, pipeline status dropdown, and internal follow-up notes timeline.
```

### Step 19: Admin Security Center, Audit Logs & User Management
```text
Implement the `super_admin`-only modules in `frontend/src/app/admin/`:
1. **Security Center (`/admin/security`):**
   - Tabs for **Security Events** (failed logins, bot rejections, invalid webhooks), **Active Sessions** (with 1-click force revoke), and **Blocked IPs** (add IPv4/IPv6/CIDR with optional expiration + unblock; handles `400 SELF_IP_BLOCK_FORBIDDEN`).
2. **Immutable Audit Logs (`/admin/audit-logs`):** Read-only searchable/paginated table of all admin actions.
3. **User & Role Management (`/admin/users`):** Invite `content_editor` or `sales_rep`, update roles/status, and handle `409 LAST_SUPER_ADMIN_GUARD`.
```

### Step 20: End-to-End Verification & Production Readiness
```text
Perform final end-to-end verification across `backend/` and `frontend/`:
1. Verify all 9 public pages in both `en` and `bn` locales and both `BDT` and `USD` currencies.
2. Test full flows: Public Quote Form → MongoDB `Lead` + `EmailOutbox` → Admin Mini-CRM status update → `AuditLog`; CMS Publish → Next.js `/api/revalidate` → Live page update; RBAC `403` checks across all 3 roles.
3. Run Lighthouse audit on public pages (target Performance >= 90, LCP < 2.5s) and verify CSP, `HttpOnly` cookies (`COOKIE_DOMAIN=.yourdomain.com`), and production `NODE_ENV=production` error masking.
4. Create root `.cpanel.yml` and `.github/workflows/deploy.yml` (optional CI/CD build + deploy) matching `deployment-cpanel.md` so the monorepo deploys cleanly to cPanel Shared Hosting via GitHub.
```

---

## Questions Before You Start Coding (Optional Confirmations)
If any of these preferences aren't decided yet, confirm them before running Step 1 & Step 5/8:
1. **Media Provider:** **Cloudinary** (easier auto-WebP) or **Cloudflare R2**?
2. **Email Provider:** **Resend** (modern API) or **SMTP (Nodemailer)**?
3. **Analytics Provider:** **Umami**, **Plausible**, or **Google Analytics 4 (GA4)**?
4. **Admin Alerts Channel:** **Telegram Bot**, **Email**, or **Slack**?
5. **Repo Structure:** Monorepo (`backend/` + `frontend/` in this workspace) or two separate Git repositories?
