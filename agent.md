# AI Agent Instructions: Code Forest IT

You are working on **Code Forest IT (Phase 1)**—a bilingual (**English / Bangla**), dual-currency (**BDT ৳ / USD $**) public software & SaaS showcase website paired with a custom **Backend Admin Control Center** (CMS, Mini-CRM, Analytics, Security & RBAC).

Read and follow these instructions before writing, modifying, or reviewing any code in this repository.

---

## 1. Source-of-Truth Documentation

Always consult the project specs before making architectural, schema, or API changes. If you modify a contract, update the corresponding spec file:

| Spec File | What It Governs |
| :--- | :--- |
| `prd.md` | Business goals, 3 user types, 9 public pages, RBAC matrix, NFRs, and Phase 1 Out-of-Scope boundaries |
| `architecture.md` | Layered Monolith structure (`Next.js` + `Express.js` + `MongoDB Atlas`), Auth/JWT+Session flow, ISR revalidation |
| `dfd.md` | System data flows (`P1`–`P6`, `E1`–`E7`, `D1`–`D8`) and Level 1 / Level 2 balancing |
| `database-schema.md` | Exact field-by-field definitions for all 12 MongoDB collections |
| `database.md` | Relationships, Unique/Compound/Sparse/TTL indexes, validation regexes, aggregations, and ACID transactions |
| `api-spec.md` | Versioned `/api/v1` endpoints, request/response envelopes, RBAC guards, and Error Code Catalog |
| `deployment-cpanel.md` | cPanel Shared Hosting + GitHub deployment setup (Passenger `server.js`, `.cpanel.yml`, `trust proxy`, Cron) |
| `prompt.md` | Sequential Backend-First build plan (Steps 1–20) |

---

## 2. Phase 1 Scope Boundaries (Do Not Build Out-of-Scope Features)

Unless explicitly instructed to start Phase 2/3, **do not** implement:
* Multi-tenant SaaS application backends or native/cross-platform Android/iOS app builds (Phase 1 SaaS demos use **interactive clickable prototypes**).
* Live payment gateway checkouts or recurring subscription billing (bKash, Nagad, SSLCommerz, Stripe).
* Public visitor registration/login on the marketing site, automated WhatsApp Business API bots (use direct `wa.me` + click tracking), or custom raw-event analytics engines from scratch.

---

## 3. Architecture & Layering Rules

### Backend (`backend/` — Express.js + TypeScript + MongoDB Atlas)
* **Strict Layered Monolith:** `routes -> middlewares -> controllers -> services -> repositories -> models`.
  * **Controllers:** Only parse validated HTTP inputs (`req.body`, `req.params`, `req.query`) and return the standard JSON envelope (`{ success, data, meta? }` or `{ success: false, error }`). Zero business logic in controllers.
  * **Services:** Own all business rules, RBAC guards, ACID transactions (`session.withTransaction`), `AuditLog` appends, and external service calls.
  * **Repositories / Models:** Mongoose schemas, indexes, and queries only.
* **Environment Validation:** Validate all env vars at startup with **Zod** (`src/config/env.ts`). Fail fast on missing secrets.
* **cPanel Shared Hosting Readiness:** Always enable `app.set('trust proxy', 1)` in Express (so `req.ip` is real behind cPanel Apache/Nginx), bind `process.env.PORT`, support `COOKIE_DOMAIN` for subdomain auth cookies, and provide root `server.js` Passenger entrypoints in both `backend/` and `frontend/`.

### Frontend (`frontend/` — Next.js App Router + TypeScript + Tailwind CSS)
* **Bilingual Routing (`next-intl`):** Public pages live under `/[locale]/...` (`en`, `bn`) with automatic **English fallback** if a Bangla field is empty.
* **Dual-Currency State:** Persist `cf_currency=BDT|USD` in a cookie + React Context. Always display explicit fixed CMS prices (`pricing.bdt`, `pricing.usd`)—never auto-convert currencies at runtime.
* **Admin Panel (`/admin/*`):** Must include `noindex` metadata and verify session/role via `/api/v1/auth/me`.

---

## 4. Non-Negotiable Security & RBAC Guardrails

1. **Server-Side RBAC:** Enforce `requireRole(...)` on every `/api/v1/admin/*` endpoint matching `prd.md`:
   * `super_admin`: Full access (only role allowed on `/admin/security/*`, `/admin/audit-logs`, `/admin/users/*`).
   * `content_editor`: Full CMS, Media & Site/SEO Settings; `403` on Mini-CRM, Security, Audit Logs, Users.
   * `sales_rep`: Full Mini-CRM (`leads`); Read-only on CMS (`403` on CMS writes); `403` on Settings, Security, Audit Logs, Users.
2. **Auth & Sessions:** Use short-lived JWT Access Tokens (`15m`) + DB-backed Refresh Tokens (`7d`, SHA-256 hashed in `sessions`) inside `HttpOnly`, `Secure`, `SameSite=Lax` cookies. Support token rotation, 5-attempt login lockout (`423 ACCOUNT_LOCKED`), and force-revocation.
3. **IP-Block Scope:** Enforce `blocked_ips` middleware on `/api/v1/auth/*`, `/api/v1/admin/*`, and public `POST` routes—**never** block public `GET` pages (protects shared Bangladesh ISP NAT users). Reject self-IP blocks (`400 SELF_IP_BLOCK_FORBIDDEN`).
4. **Last Super Admin Guard:** Never allow demoting or suspending the only remaining active `super_admin` (`409 LAST_SUPER_ADMIN_GUARD`).
5. **Immutable Audit Logs:** `audit_logs` is append-only. Never expose `PUT`, `PATCH`, or `DELETE` routes for `audit_logs`.
6. **Input & Output Hardening:**
   * Sanitize all CMS rich-text/Markdown HTML (`sanitize-html`) to prevent Stored XSS.
   * Protect public forms with Cloudflare Turnstile + hidden honeypot (`website_hp`) + per-IP rate limiting.
   * Whitelist only Calendly and the prototype host in CSP `frame-src`; set `frame-ancestors 'none'` on `/admin/*`.
   * Never return raw stack traces or Mongoose internals when `NODE_ENV=production`.

---

## 5. Data Integrity & Resilience Rules

* **Optimistic Locking:** `PATCH /api/v1/admin/cms/:id` must match `{ _id, version }` and `$inc: { version: 1 }`, returning `409 VERSION_CONFLICT` on mismatch.
* **ISR Revalidation:** After any CMS publish, update, delete, or `site_settings` change, trigger a non-blocking `POST ${FRONTEND_URL}/api/revalidate` with `REVALIDATE_SECRET`.
* **ACID Transactions:** Wrap multi-collection writes (`leads` + `email_outbox`, `leads` + `audit_logs`, `cms_items` + `audit_logs`, `users` + `sessions` + `audit_logs`) in MongoDB transactions.
* **Non-Blocking Fallbacks:**
  * If email sending fails after saving a lead, return `201 Created` with `referenceId` and let the `email_outbox` worker retry asynchronously.
  * If Umami/Plausible/GA4 times out, return `200 OK` with `{ degraded: true, data: null }` so the Admin Dashboard remains usable.
* **Idempotency & Sequences:** Verify Calendly webhook signatures (`401` on invalid) and deduplicate via `externalEventId` sparse unique index. Generate `leads.referenceId` (`CF-YYYY-NNNN`) atomically via the `counters` collection. Flag repeat public leads via `possibleDuplicateOf` without blocking submission.

---

## 6. Verification Checklist Before Finishing Any Task

* [ ] TypeScript compiles cleanly (`tsc --noEmit` / `npm run build`) in modified packages.
* [ ] All request inputs are validated with Zod and errors follow the `api-spec.md` Error Code Catalog.
* [ ] RBAC `403` guards, `version` conflict `409`, and public `status: 'published'` filters are verified.
* [ ] No secrets, passwords, raw tokens, or PII are logged or committed.
