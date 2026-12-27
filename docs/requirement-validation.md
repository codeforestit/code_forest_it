# Requirement Validation & Engineering Audit: Code Forest IT

**Audited Document:** `prd.md`  
**Scope:** Phase 1 — Public Website (Bilingual EN/BN, BDT/USD) & Backend Admin Dashboard (CMS, Mini-CRM, Analytics, Security, RBAC)  
**Purpose:** Identify missing flows, edge cases, error handling, security, validation, permission, notification, and exception requirements before system architecture & development.

---

## 1. Missing Flows

| ID | Missing Flow | Current Gap in `prd.md` | Recommended Addition |
| :--- | :--- | :--- | :--- |
| **MF-01** | **Admin Onboarding & Password Reset** | Login is defined, and RBAC has 3 roles, but there is no flow for Super Admin inviting/creating Content Editor & Sales Rep accounts, or for forgotten password recovery. | Add Super Admin user invite/reset flow + secure time-limited password reset token flow. |
| **MF-02** | **Manual Lead Entry in Mini-CRM** | Flow A states direct `wa.me` WhatsApp leads are logged manually by the Sales Rep, but Flow C only covers reviewing incoming form leads. | Add a *"Create Lead Manually"* flow in Mini-CRM (with source = `WhatsApp Direct` / `Referral`). |
| **MF-03** | **Calendly Webhook Sync (Book / Reschedule / Cancel)** | Flow A mentions Calendly embed, but lacks the backend flow for syncing bookings, reschedules, or cancellations into Mini-CRM. | Integrate Calendly webhooks to auto-create/update lead records and discovery call timestamps. |
| **MF-04** | **CMS Draft, Preview & Bilingual Fallback** | CMS supports publishing/hiding content in EN & BN, but lacks a draft preview flow and behavior when one language translation is incomplete. | Add `Draft` / `Published` / `Hidden` states, private admin preview URL, and EN fallback if BN translation is missing. |
| **MF-05** | **Support Ticket Routing & Closure** | Support Contact Form is included, but its lifecycle inside Mini-CRM is undefined. | Tag Support submissions separately (`Type: Support`) with status flow (*Open → In Progress → Resolved*). |
| **MF-06** | **Media Upload & Asset Management** | Case studies and SaaS previews need images/screenshots, but upload, replacement, and deletion flows are missing. | Add media upload/library flow with format/size checks and cleanup on item deletion. |

---

## 2. Edge Cases

* **EC-01 (Language & Currency Persistence):** Switching **EN ↔ BN** or **BDT ↔ USD** while filling out a quote form must not wipe entered form fields; state should persist via URL/cookie/localStorage.
* **EC-02 (Duplicate Lead Submissions):** Double-clicking "Submit" or submitting both a Contact form and Calendly booking for the same inquiry should be handled via submit-button debounce and email/phone duplicate detection or grouping in Mini-CRM.
* **EC-03 (Shared ISP / Self-IP Blocking):** Bangladesh mobile ISPs use shared NAT IPs. A 1-click IP block must prevent the Super Admin from blocking their own active IP and support unblocking/expiring temporary blocks.
* **EC-04 (Interactive Prototype Load Failure):** If a third-party clickable prototype iframe fails to load (slow network or mobile browser restriction), show a fallback preview gallery + *"Open Prototype in New Tab"* button.
* **EC-05 (Empty States):** If a blog category, SaaS hub, or case study filter has 0 published items, render a clean empty state instead of a broken layout.
* **EC-06 (Concurrent Admin Edits):** If two admins edit the same CMS record simultaneously, use optimistic locking (`updated_at` check) to warn before overwriting.
* **EC-07 (Currency Rounding):** Store explicit fixed BDT and USD values in CMS rather than live-converting on the fly, avoiding awkward decimals (e.g., `৳11,943.27`).

---

## 3. Error Handling

* **EH-01 (Form Validation & Network Errors):** Failed submissions must preserve user inputs, highlight invalid fields inline in the active language (EN or BN), and show a clear retry message on timeout.
* **EH-02 (Third-Party Outages):** If Calendly, Analytics API (Plausible/Umami/GA4), or Transactional Email fails, the core website and Mini-CRM database writes must continue functioning gracefully with non-blocking fallback UI.
* **EH-03 (Branded HTTP Error Pages):** Provide bilingual custom `404 Not Found` (e.g., unpublished/deleted blog slug) and `500 Server Error` pages without exposing stack traces.
* **EH-04 (CMS Upload & Slug Errors):** Reject duplicate URL slugs, oversized images, or invalid file types with specific, actionable admin error messages.

---

## 4. Security

* **SEC-01 (Brute-Force & Account Lockout):** Enforce login rate-limiting (e.g., 5 failed attempts → temporary lockout + IP log) and support optional 2FA/MFA for the Super Admin account.
* **SEC-02 (Stored XSS Prevention):** Sanitize all CMS rich-text/Markdown inputs (Blog Posts, Case Studies, FAQ) on save and render.
* **SEC-03 (CSP & Iframe Hardening):** Configure strict `Content-Security-Policy` headers whitelisting only trusted `frame-src` domains (Calendly and the prototype host) and `frame-ancestors 'none'` on admin routes.
* **SEC-04 (Bot & Spam Defense):** Protect public Quote, Contact, and Support forms with server-side CAPTCHA (e.g., Cloudflare Turnstile) + honeypot field + per-IP rate limits.
* **SEC-05 (CSRF & Session Security):** Use `HttpOnly`, `Secure`, `SameSite` session cookies/tokens and CSRF protection on all state-changing admin endpoints.
* **SEC-06 (Immutable Audit Logs):** Make admin audit logs append-only at the API/DB level—no admin role (including Super Admin) should be able to edit or delete audit history via the dashboard.

---

## 5. Validation

* **VAL-01 (Public Lead & Support Forms):**
  * Required fields: Name, Email/Phone, Market (`BD` / `Foreign`), Message/Project Type.
  * Phone validation supporting Bangladesh (`+8801...` / `01...`) and international E.164 formats.
  * Strict enum validation for Budget Range, Timeline, and Service Type.
* **VAL-02 (CMS & SEO Inputs):**
  * URL slugs: lowercase alphanumeric + hyphens only, unique per entity type.
  * Pricing fields: non-negative numbers for both BDT and USD.
  * Media files: whitelist MIME types (`image/jpeg`, `image/png`, `image/webp`) and max file size (e.g., 5 MB).
  * SEO Meta Title (<= 60 chars recommended) and Meta Description (<= 160 chars recommended) length indicators.
* **VAL-03 (Security Rules):** Validate IPv4/IPv6/CIDR format before creating an IP block entry.

---

## 6. Permissions (RBAC Enforcement)

* **PERM-01 (Server-Side RBAC Middleware):** Enforce role checks on every backend API route—never rely solely on hiding frontend dashboard tabs.
  * `Content Editor`: `403 Forbidden` on `/api/admin/crm/*`, `/api/admin/security/*`, `/api/admin/users/*`.
  * `Sales Rep`: `403 Forbidden` on `/api/admin/cms/*`, `/api/admin/settings/*`, `/api/admin/security/*`, `/api/admin/users/*`.
* **PERM-02 (Public vs. Draft Isolation):** Public APIs and SSR pages must strictly query `status = 'published'`. Only authenticated `Super Admin` or `Content Editor` sessions can view `draft` or `hidden` items.
* **PERM-03 (Last Super Admin Safeguard):** Prevent Super Admin from deleting or demoting their own role if they are the only active Super Admin.

---

## 7. Notifications

* **NOTIF-01 (User Confirmation):** Send an immediate localized confirmation email (EN or BN) after Quote, Contact, or Support form submission containing a reference ID.
* **NOTIF-02 (Admin Lead Alerts):** Send real-time alerts (Email and/or Telegram/Slack webhook) to Super Admin / Sales Rep when a new lead, Calendly booking, or Support inquiry arrives.
* **NOTIF-03 (Security Alerts):** Notify Super Admin via email when automated IP blocking triggers or repeated failed admin login attempts occur.
* **NOTIF-04 (Admin UI Feedback):** Show toast notifications for all CMS/CRM actions and warn before navigating away with unsaved CMS form changes.

---

## 8. Exceptions

* **EXC-01 (Email Failure After Lead Save):** If saving a lead to the database succeeds but the confirmation email fails, **do not** fail the user's request; log the email exception and queue a background retry.
* **EXC-02 (Calendly Webhook Failures):** Verify webhook signatures (return `401` on invalid signature) and use Calendly event IDs as idempotency keys so retried webhooks do not create duplicate Mini-CRM records.
* **EXC-03 (Analytics API Timeout):** If Plausible/Umami/GA4 API fails or times out, render the Admin Dashboard with Mini-CRM/CMS data intact and display a non-blocking *"Traffic analytics temporarily unavailable"* notice.
* **EXC-04 (Database Transaction Integrity):** Wrap multi-table operations (e.g., updating lead status + adding timeline note + writing audit log) in atomic DB transactions so partial writes never occur on exception.
