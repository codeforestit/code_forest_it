# Product Requirements Document (PRD): Code Forest IT — Official Website & Backend Control Center

**Based on:** `idea.md`  
**Phase Scope:** Phase 1 — Foundation, Website & Backend Admin Dashboard Launch  
**Target Markets:** Bangladesh (Primary Local Market) & Global (International Clients)

---

## 1. Project Overview

**Code Forest IT** is a software development, productized services, and multi-platform SaaS company focused on delivering measurable Business ROI (time saved, reduced manual errors, lower operational costs) rather than selling raw code.

This Phase 1 product encompasses two interconnected systems:
1. **Official Public Website:** A fast, SEO-optimized, 9-page lead-generation and SaaS showcase platform built for both Bangladesh and international audiences.
2. **Backend Admin Dashboard & Control Center:** A secure, role-protected panel enabling internal teams to manage website content dynamically (CMS), track and qualify leads (Mini-CRM), monitor website traffic, and oversee system security without manual code edits.

### Primary Goals
* Generate qualified leads for **Productized Services** and **Custom Software Development** to establish early cash flow and case studies.
* Serve as the central **SaaS Products Hub** with interactive live demos and cross-platform (Web, Android, iOS) visibility.
* Provide full operational control over content, lead pipelines, analytics, and security from one dashboard.

---

## 2. Target Users & Primary User Stories

Code Forest IT serves **3 primary user groups**:

1. **Service Client (BD & Foreign):** Businesses or founders looking to purchase custom software or fixed-scope productized packages.
2. **SaaS Explorer / Buyer:** Prospective customers evaluating Code Forest IT's ready-made SaaS products (Web, Android, iOS) or testing an interactive clickable prototype.
3. **Internal Admin Team (Role-Based Access Control):**
   * **Super Admin / Developer:** Full system control—RBAC user management, security monitoring, IP blocking, audit logs, site/SEO settings, CMS, and Mini-CRM.
   * **Content Editor:** Manages CMS content (Services, Packages, SaaS Products, Case Studies, Testimonials, Blog Posts, FAQ, and SEO metadata) in both English and Bangla.
   * **Sales Rep:** Manages the Mini-CRM Unified Inbox, updates lead pipeline statuses, tags markets (*BD* vs. *Foreign*), and records internal follow-up notes.

### Primary User Stories
* **As a Service Client (BD & Foreign):** I want to see Code Forest IT's portfolio, real Business ROI (how much time and money will be saved), and transparent fixed-tier pricing without needing to understand technical code jargon, so that I can trust the team and easily reach out via WhatsApp or an inquiry form.
* **As a SaaS Explorer / Buyer:** I want to test a live demo of a ready-made SaaS product and preview its Android/iOS mobile app experience before buying, so that I can verify it fits my business workflow.
* **As an Admin / Developer:** I want to update website content without editing code, track and manage client messages in a pipeline, and monitor traffic and security alerts from a single dashboard.

---

## 3. Core Features

### A. Public Website (9 Required Pages — Bilingual EN/BN & Dual-Currency BDT/USD)
* **Global UX Controls:** Language switcher (**English / Bangla**) and Currency switcher (**BDT ৳ / USD $**) across pricing, services, and SaaS pages.

1. **Home Page:** ROI-driven value proposition, Services & SaaS Products overview, featured case studies, client testimonials, and primary CTAs (*"Book a Free Consultation"* / *"Explore SaaS Products"*).
2. **Services Page:** Breakdown of Custom Software Development, Mobile App Development (Android/iOS), and Productized Service Packages with deliverables and starting prices (BDT/USD).
3. **SaaS Products Hub:** Showcase of in-house SaaS products with **interactive clickable prototype** demos, feature highlights, Android/iOS app badges, and links to dedicated product landing pages.
4. **Portfolio / Case Studies:** Projects structured as **Problem → Solution → Business ROI**, highlighting measurable business impact.
5. **Pricing / Packages:** Transparent fixed-tier pricing (BDT/USD) for Productized Services and SaaS plans, plus a *"Request Custom Quote"* flow for enterprise needs.
6. **About Us:** Company mission, ROI-first philosophy, core tech stack, development process, and team/founder credibility.
7. **Contact / Book a Demo:** Smart project inquiry form (project type, budget range, timeline), floating direct `wa.me` WhatsApp button (Bangladesh clients, click-tracked), and **Calendly embed** for discovery calls (international clients).
8. **Blog / Resources:** SEO-focused educational articles on business automation, ROI guides, and product updates.
9. **Legal & Support Pages:** Privacy Policy, Terms of Service, Refund/SLA Policy, and an **FAQ + Support Contact Form**.

### B. Backend Admin Dashboard & Control Center
1. **Dashboard Overview & KPI Summary:**
   * Real-time metric cards (total visitors, new client inquiries, active SaaS demo clicks, conversion rates, recent admin activity).
   * Interactive charts for weekly/monthly traffic growth and lead generation trends.
2. **Dynamic Website Management (CMS):**
   * Create, edit, preview (`Draft`), publish, or hide Services, Productized Packages, Pricing Tiers (explicit BDT & USD values), SaaS Products, Case Studies, Testimonials, Blog Posts, and FAQ entries in **English and Bangla** (with automatic English fallback if a Bangla translation is incomplete).
   * **Media Library & Asset Management:** Upload, preview, replace, and delete screenshots/images with MIME-type and file-size validation.
   * Site & SEO Settings: manage hero banners, contact details, WhatsApp links, meta titles, and meta descriptions.
3. **Client Message & Lead Analysis (Mini-CRM):**
   * **Unified Inbox:** Centralized view and filtering for all contact/quote form submissions, **Calendly webhook bookings** (create/reschedule/cancel), **Support tickets** (`Type: Support`, *Open → In Progress → Resolved*), and **manually logged `wa.me` WhatsApp leads**.
   * **Lead Pipeline & Tagging:** Status tracking (*New → Contacted → Proposal Sent → Won / Lost*) and categorization by market (*Bangladesh vs. Foreign*), service type, and budget range, plus internal follow-up notes and duplicate email/phone detection.
   * **Lead Insights:** Identify top-inquired services/SaaS products and highest-performing lead sources.
4. **Website Traffic & Behavior Analytics:**
   * Page views, unique visitors, bounce rate, and average session duration (integrating lightweight analytics or GA4/Plausible/Umami as recommended in `idea.md`, with graceful non-blocking fallback if the analytics API is unavailable).
   * Traffic source breakdown (Google Search, Facebook, LinkedIn, Direct) and geo distribution (Local vs. Global).
   * Conversion tracking for top pages, CTA clicks (`wa.me`, CTAs), and SaaS prototype demo engagement.
5. **Security Analysis, RBAC & User Management:**
   * **Access & Login Protection:** Server-side RBAC enforcement, Super Admin user invite & secure password-reset flow, failed admin login tracking with account lockout/rate-limiting, suspicious IP detection, active session management, and 1-click IP blocking (with **self-IP block safeguard** and temporary block expiration).
   * **Spam & Bot Defense:** Contact/Quote/Support form spam filtering (Turnstile/reCAPTCHA + honeypot + per-IP rate limits) and logging of blocked bot/malicious requests.
   * **Immutable Audit Logs & System Health:** Append-only chronological log of all admin edits (cannot be edited or deleted via UI), server uptime/API error monitoring, and SSL/security status checks.

---

## 4. User Flows

### Part 1: Frontend User Flows

#### Flow A: Custom / Productized Service Client (BD & Foreign)
1. **Entry:** Visitor arrives on the **Home Page** from Google Search, Facebook, or LinkedIn.
2. **Trust Building:** Reads the ROI-focused hero message → navigates to **Portfolio / Case Studies** to review past projects structured as **Problem → Solution → Business ROI**.
3. **Selection:** Visits the **Services** and **Pricing / Packages** pages to decide between a fixed-price **Productized Package** or **Custom Software Development**.
4. **Action (Conversion):**
   * **BD Client:** Clicks the floating **WhatsApp** button to open `wa.me` directly (click event logged in analytics), or fills out the quick quote form.
   * **Foreign Client:** Navigates to **Contact / Book a Demo**, enters project details (project type, budget range, timeline), and submits the form or books a discovery call via the **Calendly embed**.
5. **Confirmation & Sync:** Form submissions trigger a localized confirmation email (EN/BN) with a reference ID and save to the backend **Mini-CRM** tagged by market (*BD* vs. *Foreign*). **Calendly webhooks** automatically sync bookings, reschedules, and cancellations into the Mini-CRM (using idempotency keys). Direct `wa.me` leads are logged manually by the Sales Rep via the *"Create Lead Manually"* form.

#### Flow B: SaaS Product Explorer / Buyer
1. **Discovery:** Visitor navigates to the **SaaS Products Hub** from the Home Page CTA or top navigation bar.
2. **Evaluation:** Selects a product tailored to their industry and views its dedicated landing page—reviewing features, **Web / Android / iOS** previews/screenshots, and fixed monthly/yearly pricing (in BDT ৳ or USD $).
3. **Trial / Action:** Clicks **"Try Live Demo"** to explore the **interactive clickable prototype** (with a fallback preview gallery + *"Open in New Tab"* option if iframe loading fails) → if satisfied, clicks **"Get Started"** or **"Request Onboarding"** to proceed.

#### Flow C: Support Inquiry Flow
1. Visitor navigates to **Legal & Support**, browses the bilingual **FAQ**, and if unresolved, submits the **Support Contact Form**.
2. Submission is spam-checked, saved to **Mini-CRM** tagged as `Type: Support` (*Open → In Progress → Resolved*), triggers an instant user confirmation email, and alerts the admin team.

---

### Part 2: Backend Admin / Developer Flows

Admin operations are divided into **Daily Operations** and **Content & Website Management**.

#### Flow D: Daily Operations (Admin / Sales Rep)
1. **Secure Login & Onboarding:** Admin/staff logs in via the protected Admin URL (rate-limited with account lockout and IP logging). New Content Editors and Sales Reps are onboarded via Super Admin invite links and support secure time-limited password resets.
2. **Dashboard Overview:** Reviews at-a-glance KPIs immediately upon login—today's visitor count, new client messages, and which SaaS demos are receiving the most clicks.
3. **Client Message & Lead Analysis (Mini-CRM):**
   * Opens new inquiries (including Calendly bookings and Support tickets) in the **Unified Inbox** to check market (*BD* vs. *Foreign*), requested service/SaaS product, and budget range.
   * Manually logs converted `wa.me` WhatsApp leads via *"Create Lead Manually"*.
   * Updates lead pipeline status: *New → Contacted → Proposal Sent → Won / Lost* (or *Open → In Progress → Resolved* for Support).
   * Saves internal follow-up notes after replying so no lead is missed.
4. **Traffic & Security Check:**
   * **Traffic:** Checks top-visited pages, visitor countries/sources, and where users drop off (bounce rate).
   * **Security:** Reviews failed admin login attempts, spam form submissions, or suspicious IPs, and blocks malicious IPs with a single click (guarded against blocking own active IP or shared ISP ranges permanently).

#### Flow E: Content & Website Management (Super Admin / Content Editor)
1. **Portfolio & Case Study Updates:** Uploads project screenshots via Media Library, creates a case study in `Draft` mode, previews it privately, and publishes with client problem and measurable Business ROI.
2. **SaaS, Service & FAQ Management:** Launches new SaaS product listings or updates service/pricing packages (explicit BDT & USD) and FAQs directly in the CMS with optimistic locking to prevent concurrent overwrite conflicts.
3. **SEO & Blog Publishing:** Publishes bilingual (EN/BN) blog posts to drive organic traffic and updates Meta Titles and Meta Descriptions for each page from the dashboard.

---

## 5. Non-Functional Requirements & RBAC Matrix

### Non-Functional Requirements (NFR)
* **Performance:** Target Lighthouse Performance score >= 90 and Largest Contentful Paint (LCP) < 2.5s on 4G mobile networks.
* **SEO & Bilingual Accessibility:** Mobile-first responsive layout (360px–1440px+), semantic HTML, server-side rendering (SSR/SSG) for search indexing, dynamic XML sitemap, and full **English / Bangla** i18n support.
* **Security:** HTTPS/SSL enforcement, hashed passwords (bcrypt/argon2), CSRF/XSS protection, input sanitization, automated login/API rate-limiting, and form spam/bot defense.
* **Availability & Reliability:** Target >= 99.5% uptime with automated database backups and API error logging.
* **Maintainability:** Modular CMS schema allowing new SaaS products, pricing tiers, case studies, and FAQ entries to be added without code changes.

### Admin RBAC Permission Matrix (Enforced Server-Side)
| Module / Capability | Super Admin | Content Editor | Sales Rep |
| :--- | :---: | :---: | :---: |
| **Dashboard KPIs & Traffic Analytics** | Full | View | View |
| **CMS (Services, SaaS, Case Studies, Blog, FAQ, Media)** | Full | Full | View |
| **Site & SEO Settings (Banners, Meta Tags, Links)** | Full | Full | No (`403`) |
| **Mini-CRM (Inbox, Manual Leads, Pipeline, Notes)** | Full | No (`403`) | Full |
| **Security Monitoring, IP Blocking & Audit Logs** | Full | No (`403`) | No (`403`) |
| **Admin User & Role Management** | Full | No (`403`) | No (`403`) |

* **RBAC Guardrails:** Public APIs strictly return `published` content only; only authenticated `Super Admin` or `Content Editor` sessions can preview `Draft` items. Super Admin cannot delete or demote the last remaining Super Admin account.

### Validation, Notifications, Error Handling & Resilience
* **Input Validation:**
  * Public forms validate required fields, email format, BD (`+8801...`/`01...`) & international E.164 phone numbers, and strict budget/timeline enums.
  * CMS validates unique lowercase URL slugs, non-negative BDT/USD prices, media MIME types (`jpeg`, `png`, `webp`) & max file size (<= 5 MB), SEO meta length indicators (<= 60 / <= 160 chars), and IPv4/IPv6/CIDR formats for IP blocks.
* **Security Hardening:** Enforce `HttpOnly`/`Secure`/`SameSite` cookies, CSRF protection, Stored XSS sanitization on rich text, strict `Content-Security-Policy` headers (`frame-src` whitelisted for Calendly & prototype host), and Turnstile/honeypot bot defense.
* **Notifications & Alerts:**
  * Localized user confirmation email (EN/BN) with reference ID upon form submission.
  * Real-time admin alerts (Email and/or Telegram/Slack) on new leads, Calendly bookings, Support tickets, and security incidents (repeated failed logins / auto-IP blocks).
  * In-app toast feedback and unsaved-changes warnings on CMS forms.
* **Edge Cases, Error Handling & Exception Resilience:**
  * Preserve form inputs and EN/BN & BDT/USD state across switches or validation errors; render branded bilingual `404` / `500` and empty-state pages.
  * **Non-blocking Email & Analytics:** If confirmation email fails after DB save, return success to the user and queue a retry; if the analytics API times out, render the admin dashboard with a non-blocking warning banner.
  * **Idempotency & Transactions:** Verify Calendly webhook signatures (`401` on invalid) with idempotency keys to prevent duplicate leads, and wrap multi-table CRM/audit writes in atomic DB transactions.

---

## 6. Out of Scope (Phase 1)

To keep Phase 1 focused on launching the official website and admin control center cleanly, the following items from the broader roadmap (`idea.md` Phases 2 & 3) are **out of scope** for this release:

* **Full Proprietary SaaS Product Development:** Building and hosting the actual multi-tenant SaaS applications (e.g., POS/Inventory, Clinic/Pharmacy, SME Operations) — belongs to Phase 2/3.
* **Native/Cross-Platform Mobile App Builds (Android & iOS):** Developing and publishing dedicated mobile apps to Google Play Store and Apple App Store — belongs to Phase 2.
* **Live Payment Gateway Checkout & Subscription Billing Engine:** Full automated recurring billing integrations (bKash, Nagad, SSLCommerz, Stripe/Paddle) for SaaS tenants — belongs to Phase 2 when flagship SaaS subscriptions launch.
* **Client Self-Service Billing & Project Portal:** A dedicated logged-in portal for service clients to pay invoices, view sprint tasks, or manage SaaS subscriptions (Phase 1 Support page covers **FAQ + Support Contact Form** only; a full searchable documentation hub is deferred).
* **Automated WhatsApp Business API Bot:** Phase 1 uses direct `wa.me` links with click tracking rather than an automated WhatsApp webhook/bot integration.
* **Custom In-House Analytics Engine from Scratch:** Building a full raw-event analytics pipeline internally; Phase 1 should rely on lightweight privacy-friendly analytics (e.g., Plausible/Umami or GA4 integration) surfaced in the dashboard.
* **Public User Registration / Accounts on the Marketing Site:** Website visitors do not need to create accounts to browse services, read blogs, or submit inquiries.
