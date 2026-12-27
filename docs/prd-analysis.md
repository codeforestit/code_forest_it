# PRD Analysis & Requirements Review: Code Forest IT

**Analyzed Document:** `prd.md` (cross-referenced with `idea.md`)  
**Role:** Senior Business Analyst & Product Analyst  
**Scope:** Phase 1 — Official Public Website & Backend Admin Dashboard

---

## 1. PRD Overview

`prd.md` defines a solid, commercially grounded Phase 1 foundation for **Code Forest IT**. Rather than building everything at once, it properly separates **Phase 1** (lead-generation website + operational admin dashboard) from **Phases 2 & 3** (multi-tenant SaaS builds, native mobile apps, and live recurring billing).

### Strategic Strengths
* **Clear Commercial Focus:** Positions the company around **Business ROI** (time/cost saved) instead of technical jargon, directly addressing trust gaps in the Bangladesh market.
* **Dual-Market Funnel:** Separates frictionless local conversion (WhatsApp / quick quote) from structured international conversion (detailed project form / calendar booking).
* **Operational Autonomy:** The CMS + Mini-CRM + Security Dashboard reduces dependency on code deployments for daily business operations.

---

## 2. Product Goals Assessment

| Goal (from `prd.md`) | Business Intent | Current Gap in Measurability |
| :--- | :--- | :--- |
| **Generate qualified leads** for Productized & Custom Services | Early cash flow and real-world case studies | No target conversion rate, monthly lead volume, or qualification criteria defined. |
| **Serve as central SaaS Products Hub** with live demos | Validate market demand before full Phase 2 SaaS build | "Live Demo" mechanism is undefined while SaaS builds are out of scope. |
| **Full operational control** from one dashboard | Manage content, leads, traffic, and security without code edits | No defined SLA for lead response or admin RBAC boundaries. |

---

## 3. User Types Analysis

`prd.md` defines **3 primary user types**:
1. **Service Client (BD & Foreign):** High-intent buyers comparing Productized Packages vs. Custom Software. *Note: BD and Foreign clients have distinct UX needs (currency, communication channel, timezone) and should be treated as two sub-segments in UI/UX.*
2. **SaaS Explorer / Buyer:** Evaluators wanting interactive proof (live demo + Web/Android/iOS previews) before committing.
3. **Admin / Developer:** Currently modeled as a single operator role. *Note: While `prd.md` Section 3B.5 mentions "Role-based access control," Section 2 only lists one internal user type. If a team (e.g., Content Writer or Sales Rep) will use the dashboard later, RBAC roles should be clarified now.*

---

## 4. Functional Requirements (FR)

### A. Public Website (Frontend)
* **FR-01 (Dynamic 9-Page Structure):** Render Home, Services, SaaS Products Hub, Dedicated SaaS Landing Pages, Portfolio/Case Studies, Pricing/Packages, About Us, Contact/Book a Demo, Blog/Resources, and Legal/Support pages.
* **FR-02 (ROI-Structured Content):** Display Case Studies in *Problem → Solution → Business ROI* format and SaaS pages with Web/Android/iOS preview galleries.
* **FR-03 (Dual-Channel Lead Capture):**
  * Floating WhatsApp CTA for rapid local engagement.
  * Smart Inquiry Form capturing name, contact, market, project type, budget range, and timeline.
  * Calendar booking integration for international discovery calls.
* **FR-04 (Interactive SaaS Demo Trigger):** Track *"Try Live Demo"* and *"Get Started / Request Onboarding"* clicks and route users to the demo experience.
* **FR-05 (Instant Submission Confirmation):** Send immediate on-screen confirmation and automated confirmation email upon form submission.
* **FR-06 (SEO & Blog Engine):** Render CMS-managed blog posts, dynamic Meta Titles, Meta Descriptions, Open Graph tags, and XML sitemap.

### B. Backend Admin Dashboard & Control Center
* **FR-07 (Authentication & Session Security):** Protected admin login with rate-limiting, IP logging, and active session management.
* **FR-08 (KPI Overview Dashboard):** Display real-time summary cards (visitors, new inquiries, SaaS demo clicks, conversion rate) and traffic/lead trend charts.
* **FR-09 (Dynamic CMS):** Full CRUD (Create, Read, Update, Publish/Hide) for Services, Productized Packages, Pricing Tiers, SaaS Products, Case Studies, Testimonials, Blog Posts, and Site/SEO Settings.
* **FR-10 (Mini-CRM & Lead Pipeline):**
  * Unified Inbox with filtering by status, market (*BD* vs. *Foreign*), service type, and budget.
  * Pipeline status updates (*New → Contacted → Proposal Sent → Won / Lost*).
  * Internal follow-up notes per lead.
* **FR-11 (Traffic & Behavior Analytics):** Surface page views, unique visitors, bounce rate, session duration, traffic sources, geo breakdown (Local vs. Global), and CTA/demo conversion metrics.
* **FR-12 (Security Monitoring & Audit Logs):** Track failed logins, spam submissions, and suspicious IPs; support 1-click IP blocking; maintain chronological admin audit logs and system health/SSL status.

---

## 5. Non-Functional Requirements (NFR)

*(Currently implicit in `prd.md`; recommended baselines below should be confirmed.)*

* **NFR-01 Performance:** Fast initial page load (target: Lighthouse Performance >= 90, LCP < 2.5s on 4G mobile networks in Bangladesh).
* **NFR-02 SEO & Mobile Responsiveness:** Mobile-first responsive UI across 360px–1440px+ viewports; semantic HTML and SSR/SSG for search engine indexing.
* **NFR-03 Security:** HTTPS/SSL enforcement, CSRF/XSS protection, input sanitization, password hashing (bcrypt/argon2), API rate-limiting, and automated spam/bot filtering (e.g., Turnstile/reCAPTCHA or honeypot).
* **NFR-04 Availability & Reliability:** Target >= 99.5%–99.9% uptime with automated database backups and API error logging.
* **NFR-05 Scalability & Maintainability:** Modular CMS schema so new SaaS products, pricing tiers, or case studies can be added without schema migrations or code changes.
* **NFR-06 Privacy & Data Protection:** Secure handling of lead PII and IP logs, with GDPR-friendly cookie/privacy notice for international visitors.

---

## 6. Missing Requirements & Identified Gaps

1. **Phase 1 "Live Demo" Paradox:** `prd.md` lists *"Try Live Demo"* as a core Phase 1 flow, while *"Full Proprietary SaaS Product Development"* is Out of Scope. **Gap:** How will the live demo work in Phase 1? (e.g., interactive UI prototype/Figma embed, seeded sandbox with mock data, or video walkthrough?)
2. **WhatsApp Lead Tracking Blind Spot:** Clicking a standard `wa.me` WhatsApp link moves the user off-site, meaning the **Mini-CRM** will *not* automatically capture their name, budget, or message. **Gap:** Should clicking WhatsApp open a quick pre-chat modal (to capture name/service first), or only log the click count while WhatsApp leads are entered manually into the CRM?
3. **Currency & Language Switching (BD vs. Global):** `prd.md` targets both Bangladesh and Foreign markets with transparent fixed-tier pricing, but does not define:
   * Currency display: **BDT (৳) vs. USD ($)** toggle or Geo-IP auto-detection?
   * Language: **English only**, or **English + Bangla** toggle?
4. **Calendar Booking Implementation:** Is the discovery call scheduler an embedded third-party tool (e.g., **Cal.com / Calendly** with webhook sync to Mini-CRM) or a custom-built booking system with timezone handling?
5. **RBAC vs. Single Admin Conflict:** Section 1 & 3B.5 specify *role-based access control*, whereas Section 2 defines only one internal operator (*Admin / Developer*). **Gap:** Do we need multi-role permissions (Super Admin, Content Editor, Sales Rep) in Phase 1, or single-admin login for MVP?
6. **Admin Notifications & Transactional Email:** `prd.md` mentions instant email confirmation to users, but omits outbound email infrastructure (SMTP/Resend/SendGrid) and instant admin alerts (email, Telegram, or WhatsApp notification when a high-value lead arrives).
7. **Media & Asset Management:** Case studies and SaaS previews require image/screenshot uploads, but storage (local vs. S3/Cloudinary), image optimization, and file size limits are unspecified.
8. **Support / Documentation Portal Scope:** Section 3A.9 includes a *"Client Support/Documentation portal"* alongside Legal pages, but doesn't clarify if this is a static FAQ/contact page in Phase 1 or a searchable knowledge base.
9. **Analytics Architecture:** `idea.md` recommended integrating Plausible/Umami/GA4 rather than building a raw analytics engine from scratch, whereas `prd.md` Section 3B.4 shows rich behavioral metrics inside the Admin Dashboard. **Gap:** Confirm whether the dashboard will embed/fetch metrics via API from Plausible/Umami/GA4.

---

## 7. Confirmed Decisions & Resolved Requirements

All open BA/PA questions have been clarified and incorporated into `prd.md`:

| # | Area | Confirmed Decision | Implementation Impact |
| :--- | :--- | :--- | :--- |
| 1 | **Phase 1 SaaS "Live Demo"** | **Interactive clickable prototype** | Embed or host clickable UI prototypes per SaaS product; track *"Try Live Demo"* click events. |
| 2 | **Currency & Language** | **BDT (৳) / USD ($) switcher** + **Bilingual (Bangla & English)** | Requires i18n routing/translation support (EN/BN) in CMS & frontend, plus dual-currency pricing fields in CMS. |
| 3 | **WhatsApp Lead Capture** | **Direct `wa.me` open** | Floating WhatsApp button opens `wa.me` directly; log click events in analytics and support manual lead entry in Mini-CRM. |
| 4 | **Calendar Booking** | **Calendly embed** | Embed Calendly widget on Contact / Book a Demo page (optional webhook sync to Mini-CRM). |
| 5 | **Admin Roles (RBAC)** | **Separate roles for Super Admin, Content Editor, and Sales Rep** | Implement RBAC middleware/permissions matrix restricting CMS, Mini-CRM, and Security/User management by role. |
| 6 | **Support Page Scope** | **FAQ + Support Contact Form** | CMS-managed FAQ accordion + Support inquiry form routed to Mini-CRM (tagged as Support). |
