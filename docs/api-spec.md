# REST API Specification: Code Forest IT (Phase 1)

**Based on:** `prd.md`, `database-schema.md`, & `database.md`  
**Base Path:** `/api/v1` · **Backend:** Express.js Layered Monolith (TypeScript + Zod)

---

## 1. Global Conventions, Auth & Response Envelope

* **Authentication:** Short-lived JWT Access Token (`15m`) + DB-backed Refresh Token (`7d`) stored in `HttpOnly`, `Secure`, `SameSite=Lax` cookies.
* **Protected Routes:** Every route under `/api/v1/admin/*` (and `/api/v1/auth/logout`, `/api/v1/auth/me`) requires a valid authenticated session. Role checks are enforced server-side via `requireRole(...)` returning `403 Forbidden` on unauthorized roles.
* **Standard JSON Envelope:**
  ```json
  // Success
  { "success": true, "data": { ... }, "meta": { "page": 1, "limit": 20, "total": 45 } }

  // Error
  { "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Human-readable error", "details": [] } }
  ```
* **Common Status Codes:** `200 OK`, `201 Created`, `400 Validation Error`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict` (duplicate slug or `version` optimistic lock mismatch), `429 Too Many Requests`.

---

## 2. Authentication & Session Endpoints (`/api/v1/auth`)

| Method | Path | Auth Required | Allowed Roles | Description |
| :--- | :--- | :---: | :--- | :--- |
| `POST` | `/api/v1/auth/login` | No (Rate-Limited + IP-Blocked) | Public | Authenticate admin/staff and set `HttpOnly` cookies |
| `POST` | `/api/v1/auth/refresh` | Refresh Cookie | Authenticated | Rotate refresh token & issue new access token |
| `POST` | `/api/v1/auth/logout` | **Yes** | All Admin Roles | Revoke current session in `sessions` & clear cookies |
| `GET` | `/api/v1/auth/me` | **Yes** | All Admin Roles | Get current authenticated user profile & role |
| `POST` | `/api/v1/auth/accept-invite` | No (Invite Token) | Invited User | Set initial password & activate account |
| `POST` | `/api/v1/auth/forgot-password` | No (Rate-Limited) | Public | Send time-limited password reset link |
| `POST` | `/api/v1/auth/reset-password` | No (Reset Token) | Public | Reset password & revoke all active sessions |

### Key Payloads
* **`POST /api/v1/auth/login`**
  * Request: `{ "email": "admin@codeforestit.com", "password": "********" }`
  * Response (`200`): `{ "success": true, "data": { "user": { "id": "...", "name": "...", "role": "super_admin" } } }`
  * Errors: `401` (Invalid credentials), `423`/`429` (Account locked after 5 failed attempts).
* **`POST /api/v1/auth/accept-invite`**
  * Request: `{ "token": "raw-invite-token", "password": "StrongPassword123!" }`
  * Response (`200`): `{ "success": true, "data": { "message": "Account activated" } }`

---

## 3. Public Website Endpoints (`/api/v1/public` — No Auth Required)

| Method | Path | Rate-Limit / Security | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/public/site-settings` | Standard | Fetch global hero, `wa.me` URL, Calendly URL, social links, default SEO |
| `GET` | `/api/v1/public/cms` | Standard | List `published` items (`?entityType=saas_product&locale=en&page=1&limit=12`) |
| `GET` | `/api/v1/public/cms/:entityType/:slug` | Standard | Fetch single `published` item with EN fallback & media URLs |
| `POST` | `/api/v1/public/leads` | Turnstile + Honeypot + IP-Block + Rate-Limit | Submit Service Quote or Support Contact Form |
| `POST` | `/api/v1/public/events` | Lightweight Rate-Limit | Log `wa_click`, `saas_demo_click`, or `cta_click` |

### Key Payloads
* **`POST /api/v1/public/leads`**
  * Request:
    ```json
    {
      "type": "service_quote",
      "market": "BD",
      "name": "Tariqul Islam",
      "email": "tariq@example.com",
      "phone": "+8801711000000",
      "serviceType": "Productized E-Commerce",
      "budgetRange": "50,000 - 1,00,000 BDT",
      "timeline": "2-4 weeks",
      "message": "Need an e-commerce site with bKash.",
      "locale": "en",
      "turnstileToken": "0.xxx...",
      "website_hp": ""
    }
    ```
  * Response (`201`): `{ "success": true, "data": { "referenceId": "CF-2026-0042", "message": "Thank you! We received your request." } }`
* **`POST /api/v1/public/events`**
  * Request: `{ "eventType": "saas_demo_click", "targetId": "forest-pos-inventory", "locale": "bn" }`
  * Response (`202`): `{ "success": true, "data": { "recorded": true } }`

---

## 4. Webhook Endpoints (`/api/v1/webhooks`)

| Method | Path | Verification | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/webhooks/calendly` | Calendly Signing Secret (`401` on invalid) | Sync `invitee.created` / `invitee.canceled` into `leads` using `externalEventId` idempotency |

* **Response (`200`):** `{ "success": true, "data": { "synced": true, "referenceId": "CF-2026-0043" } }`

---

## 5. Protected Admin Endpoints (`/api/v1/admin` — Auth Required)

All paths below require a valid authenticated session **and** pass IP-block + server-side RBAC middleware.

### A. Dashboard & Analytics
| Method | Path | Allowed Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/dashboard/kpis` | `super_admin`, `content_editor`, `sales_rep` | Real-time KPI cards (leads, demo clicks, threats, recent audit activity) |
| `GET` | `/api/v1/admin/analytics/traffic` | `super_admin`, `content_editor`, `sales_rep` | Cached Umami/Plausible/GA4 traffic stats (non-blocking fallback on timeout) |

### B. Dynamic CMS & Media (`403` for `sales_rep` on writes)
| Method | Path | Allowed Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/cms` | `super_admin`, `content_editor`, `sales_rep` | List all CMS items (including `draft` & `hidden`) |
| `GET` | `/api/v1/admin/cms/:id/preview` | `super_admin`, `content_editor` | Private preview of a `draft` CMS item |
| `POST` | `/api/v1/admin/cms` | `super_admin`, `content_editor` | Create CMS item (sanitizes HTML, validates unique slug, triggers ISR) |
| `PATCH` | `/api/v1/admin/cms/:id` | `super_admin`, `content_editor` | Update CMS item (requires `version` for optimistic locking; triggers `/api/revalidate`) |
| `DELETE` | `/api/v1/admin/cms/:id` | `super_admin`, `content_editor` | Delete/archive CMS item & trigger ISR |
| `PUT` | `/api/v1/admin/site-settings` | `super_admin`, `content_editor` | Update global hero, WhatsApp link, Calendly URL, SEO defaults |
| `POST` | `/api/v1/admin/media` | `super_admin`, `content_editor` | Upload JPEG/PNG/WebP (`<= 5 MB`) to Cloudinary/R2 & save `media_assets` |
| `DELETE` | `/api/v1/admin/media/:id` | `super_admin`, `content_editor` | Delete media asset from storage & DB |

* **`PATCH /api/v1/admin/cms/:id`**
  * Request: `{ "status": "published", "pricing": { "bdt": 1500, "usd": 19, "billingCycle": "monthly" }, "version": 1 }`
  * Response (`200`): `{ "success": true, "data": { "id": "...", "version": 2, "status": "published" } }`
  * Conflict (`409`): `{ "success": false, "error": { "code": "VERSION_CONFLICT", "message": "Item was modified by another admin." } }`

### C. Mini-CRM (`403` for `content_editor`)
| Method | Path | Allowed Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/leads` | `super_admin`, `sales_rep` | Filter Unified Inbox (`?market=BD&pipelineStatus=new&type=service_quote`) |
| `POST` | `/api/v1/admin/leads` | `super_admin`, `sales_rep` | Manually log a converted `wa.me` WhatsApp lead (`type: "whatsapp_manual"`) |
| `GET` | `/api/v1/admin/leads/:id` | `super_admin`, `sales_rep` | Get full lead details, duplicate flag, and internal notes |
| `PATCH` | `/api/v1/admin/leads/:id` | `super_admin`, `sales_rep` | Update `pipelineStatus` or `assignedTo` (atomic DB transaction + `audit_logs`) |
| `POST` | `/api/v1/admin/leads/:id/notes` | `super_admin`, `sales_rep` | Append internal follow-up note (`leads.notes[]`) |

* **`PATCH /api/v1/admin/leads/:id`**
  * Request: `{ "pipelineStatus": "proposal_sent", "assignedTo": "6758a..." }`
  * Response (`200`): `{ "success": true, "data": { "id": "...", "pipelineStatus": "proposal_sent" } }`

### D. Security, Audit Logs & User Management (`super_admin` ONLY — `403` for others)
| Method | Path | Allowed Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/security/events` | `super_admin` | List failed logins, bot rejections, and invalid webhook attempts |
| `GET` | `/api/v1/admin/security/sessions` | `super_admin` | List active admin sessions (`sessions`) |
| `DELETE` | `/api/v1/admin/security/sessions/:id` | `super_admin` | Force-revoke an active session |
| `GET` | `/api/v1/admin/security/blocked-ips` | `super_admin` | List active IP/CIDR block rules |
| `POST` | `/api/v1/admin/security/blocked-ips` | `super_admin` | Block an IP/CIDR (`expiresAt` optional; rejects Super Admin's own active IP) |
| `DELETE` | `/api/v1/admin/security/blocked-ips/:id` | `super_admin` | Unblock an IP/CIDR rule |
| `GET` | `/api/v1/admin/audit-logs` | `super_admin` | Read-only chronological audit logs (no PUT/PATCH/DELETE exposed) |
| `GET` | `/api/v1/admin/users` | `super_admin` | List admin team accounts |
| `POST` | `/api/v1/admin/users/invite` | `super_admin` | Invite a new `content_editor` or `sales_rep` |
| `PATCH` | `/api/v1/admin/users/:id` | `super_admin` | Update role or status (blocks demoting/suspending the last `super_admin`) |

* **`POST /api/v1/admin/security/blocked-ips`**
  * Request: `{ "cidrOrIp": "203.0.113.45", "reason": "Repeated brute-force login", "expiresAt": "2026-12-17T00:00:00Z" }`
  * Response (`201`): `{ "success": true, "data": { "id": "...", "cidrOrIp": "203.0.113.45" } }`

---

## 6. API Version Control & Deprecation Policy

* **URI Path Versioning (`/api/v1`):**
  * All endpoints are mounted under `/api/v1` in Express (`app.use('/api/v1', v1Router)`).
  * **Non-Breaking Changes (Stay in `v1`):** Adding optional request fields, adding new response properties, or adding new endpoints/entity types.
  * **Breaking Changes (Require `v2`):** Removing/renaming response fields, changing field data types, changing auth/RBAC semantics, or altering error envelope structure must be introduced under `/api/v2` while keeping `/api/v1` active.
* **CMS Optimistic Concurrency Control (`version`):**
  * Distinct from API URI versioning, mutable CMS documents carry an integer `version` field.
  * `PATCH /api/v1/admin/cms/:id` requires the client's last-seen `version`; if the DB `version` has changed, the API rejects the update with `409 Conflict` (`VERSION_CONFLICT`) instead of silently overwriting.
* **Deprecation Headers (When `v2` is introduced):**
  * Deprecated `v1` routes return `Deprecation: true` and `Sunset: <HTTP-date>` headers for at least 90 days before removal.

---

## 7. Centralized Error Handling & Error Code Catalog

All Express controllers forward errors to a single global `errorHandler` middleware (`next(err)`). Stack traces and raw MongoDB/Mongoose internals are **never** exposed in production responses (`NODE_ENV=production`).

### Standard Error Response Shape
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": [
      { "field": "phone", "message": "Must be a valid BD (+8801...) or E.164 phone number" }
    ],
    "requestId": "req_01J9XYZ..."
  }
}
```

### Error Code Catalog
| HTTP Status | Error Code | Trigger Condition |
| :---: | :--- | :--- |
| `400` | `VALIDATION_ERROR` | Zod schema or Mongoose validation failure (includes field-level `details[]`) |
| `400` | `INVALID_FILE_TYPE` / `FILE_TOO_LARGE` | Media upload not JPEG/PNG/WebP or exceeds `5 MB` |
| `400` | `SELF_IP_BLOCK_FORBIDDEN` | Super Admin attempts to block their own active IP address |
| `401` | `UNAUTHORIZED` | Missing, expired, or revoked JWT/refresh session cookie |
| `401` | `INVALID_WEBHOOK_SIGNATURE` | Calendly webhook signature verification failed (logged to `security_events`) |
| `403` | `FORBIDDEN` | Authenticated user's RBAC role lacks permission for the route |
| `403` | `IP_BLOCKED` | Requesting IP matches an active rule in `blocked_ips` (auth/admin/POST routes) |
| `403` | `BOT_VERIFICATION_FAILED` | Cloudflare Turnstile or honeypot check failed (logged to `security_events`) |
| `404` | `NOT_FOUND` | Resource ID or published `slug` does not exist |
| `409` | `DUPLICATE_SLUG` / `DUPLICATE_EMAIL` | MongoDB `E11000` unique index violation |
| `409` | `VERSION_CONFLICT` | CMS `version` mismatch during concurrent admin edit |
| `409` | `LAST_SUPER_ADMIN_GUARD` | Attempt to demote or suspend the only active `super_admin` |
| `423` | `ACCOUNT_LOCKED` | 5 consecutive failed login attempts (temporary lockout active) |
| `429` | `RATE_LIMITED` | Exceeded per-IP rate limit (includes `Retry-After` header) |
| `500` | `INTERNAL_SERVER_ERROR` | Unhandled exception (logged with `requestId` & stack internally; generic message to client) |

### Graceful Non-Blocking Fallbacks
* **Email Delivery Failure:** If `leads` saves in MongoDB but Resend/SMTP fails, the API still returns `201 Created` with `referenceId` and queues a retry in `email_outbox` (`D8`).
* **Analytics API Timeout:** If Umami/Plausible/GA4 times out, `GET /api/v1/admin/analytics/traffic` returns `200 OK` with `{ degraded: true, data: null, message: "Traffic analytics temporarily unavailable" }` so the Admin Dashboard stays operational.
