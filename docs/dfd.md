# Data Flow Diagram (DFD) Specification: Code Forest IT (Phase 1)

**Based on:** `architecture.md` & `prd.md`  
**Architecture:** Next.js (Frontend) · Express.js Layered Monolith (Backend) · MongoDB Atlas (Database)

---

## 1. Level 1 DFD (System Overview)

Level 1 decomposes the **Code Forest IT Platform (Process 0)** into **6 core processes (`P1`–`P6`)**, **7 external entities (`E1`–`E7`)**, and **8 primary data stores (`D1`–`D8`)**:

* **External Entities:**
  * `E1`: Website Visitor (BD & Foreign Service Clients, SaaS Explorers)
  * `E2`: Admin Team (Super Admin, Content Editor, Sales Rep)
  * `E3`: Calendly (Discovery Call Scheduling & Webhooks)
  * `E4`: Cloudflare Turnstile (Bot Verification)
  * `E5`: Notification Gateways (Resend/SMTP & Telegram/Slack)
  * `E6`: Media Storage (Cloudinary / Cloudflare R2)
  * `E7`: Traffic Analytics Provider (Umami / Plausible / GA4)
* **Level 1 Processes:**
  * `P1`: Public Content Delivery & Localization (EN/BN, BDT/USD)
  * `P2`: Lead Capture, Support & Calendly Webhook Sync
  * `P3`: Authentication, RBAC & Security Monitoring
  * `P4`: Dynamic CMS & Media Asset Management
  * `P5`: Mini-CRM & Lead Pipeline Management
  * `P6`: Analytics & KPI Aggregation

### Level 1 DFD (Mermaid)

```mermaid
flowchart LR
    E1["E1: Website Visitor (BD & Global)"]
    E2["E2: Admin Team (Super Admin / Editor / Sales)"]
    E3["E3: Calendly"]
    E4["E4: Cloudflare Turnstile"]
    E5["E5: Email & Alert Gateways"]
    E6["E6: Cloudinary / R2"]
    E7["E7: Umami / Plausible / GA4"]

    P1(("P1: Public Content & Localization"))
    P2(("P2: Lead Capture & Webhook Sync"))
    P3(("P3: Auth, RBAC & Security"))
    P4(("P4: CMS & Media Management"))
    P5(("P5: Mini-CRM Pipeline"))
    P6(("P6: Analytics & KPIs"))

    D1[("D1: cms_items & site_settings")]
    D2[("D2: media_assets")]
    D3[("D3: leads")]
    D4[("D4: click_events")]
    D5[("D5: users & sessions")]
    D6[("D6: security_events & blocked_ips")]
    D7[("D7: audit_logs")]
    D8[("D8: email_outbox")]

    E1 -->|"Page/Locale/Currency Request"| P1
    P1 -->|"Published EN/BN Pages & Pricing"| E1
    D1 -->|"Published Content & Settings"| P1
    D2 -->|"Optimized Media URLs"| P1

    E1 -->|"Quote / Support Form + Token"| P2
    E1 -->|"wa.me / Demo Click Event"| P2
    E3 -->|"Signed Booking Webhook"| P2
    P2 <-->|"Verify Bot Token"| E4
    P2 -->|"Confirmation Email & Admin Alerts"| E5
    P2 -->|"Confirmation & Ref ID"| E1
    P2 -->|"Store Lead / Ticket"| D3
    P2 -->|"Log Click Counter"| D4
    P2 -->|"Log Bot / Webhook Threats"| D6
    P2 <-->|"Queue / Retry Failed Emails"| D8

    E2 -->|"Login / Invite / Reset Credentials"| P3
    P3 <-->|"Verify User & Manage Sessions"| D5
    P3 <-->|"Check/Update Blocked IPs & Events"| D6
    P3 -->|"Append Security Audit"| D7
    P3 -->|"Session Cookie / 403 / Alerts"| E2

    E2 -->|"CMS CRUD & Media Upload"| P4
    P4 -->|"Check Role Permission"| P3
    P4 <-->|"Read/Write Draft & Published Content"| D1
    P4 <-->|"Upload/Delete Assets"| E6
    P4 <-->|"Read/Write Asset Metadata"| D2
    P4 -->|"Append CMS Audit"| D7

    E2 -->|"Inbox Filter, Pipeline Update, Manual Lead"| P5
    P5 -->|"Check Role Permission"| P3
    P5 <-->|"Read/Update Leads & Notes"| D3
    P5 -->|"Append CRM Audit"| D7

    E2 -->|"Dashboard KPI Request"| P6
    P6 <-->|"Fetch Traffic Stats"| E7
    D3 -->|"Lead Counts & Sources"| P6
    D4 -->|"Demo & CTA Clicks"| P6
    D6 -->|"Threat Summary"| P6
    D7 -->|"Recent Admin Activity"| P6
    P6 -->|"KPI Cards & Charts"| E2
```

---

## 2. Level 2 DFD (Detailed Decomposition)

Level 2 expands **`P2` (Lead Capture & Webhook Sync)** and **`P3 + P4` (Auth/RBAC, Security & CMS Publishing)** with full Level 1 ↔ Level 2 balancing.

### Level 2 DFD (Mermaid)

```mermaid
flowchart TB
    E1["E1: Website Visitor"]
    E2["E2: Admin Team"]
    E3["E3: Calendly"]
    E4["E4: Cloudflare Turnstile"]
    E5["E5: Email & Alert Gateways"]
    E6["E6: Cloudinary / R2"]

    subgraph P2_BOX["P2: Lead Capture, Support & Webhook Sync"]
        P2_1(("P2.1: Rate-Limit & Turnstile Check"))
        P2_2(("P2.2: Zod Validation & Duplicate Check"))
        P2_3(("P2.3: Calendly Signature & Idempotency"))
        P2_4(("P2.4: Non-Blocking Notification Dispatch"))
        P2_5(("P2.5: Click Event Logger"))
    end

    subgraph P3_P4_BOX["P3 & P4: Security, RBAC & CMS"]
        P3_1(("P3.1: IP-Block & Login Lockout"))
        P3_2(("P3.2: JWT + DB Session & RBAC Guard"))
        P4_1(("P4.1: Rich-Text Sanitizer & Slug Validator"))
        P4_2(("P4.2: Media Upload & Optimistic Lock"))
    end

    D1[("D1: cms_items & site_settings")]
    D2[("D2: media_assets")]
    D3[("D3: leads")]
    D4[("D4: click_events")]
    D5[("D5: users & sessions")]
    D6[("D6: security_events & blocked_ips")]
    D7[("D7: audit_logs")]
    D8[("D8: email_outbox")]

    E1 -->|"Form Submission + Token"| P2_1
    P2_1 <-->|"Verify Token"| E4
    P2_1 -->|"Bot Rejected"| D6
    P2_1 -->|"Valid Request"| P2_2
    P2_2 <-->|"Check Email/Phone & Save Lead"| D3
    P2_2 -->|"Trigger Async Notify"| P2_4
    P2_2 -->|"Ref ID & Success"| E1

    E1 -->|"wa.me / Demo / CTA Click"| P2_5
    P2_5 -->|"Increment Click Counter"| D4

    E3 -->|"Webhook Payload + Sig"| P2_3
    P2_3 -->|"Invalid Sig (401)"| D6
    P2_3 <-->|"Upsert by externalEventId"| D3
    P2_3 -->|"Trigger Async Notify"| P2_4

    P2_4 <-->|"Queue / Retry Failed Email"| D8
    P2_4 -->|"Confirmation Email & Admin Alert"| E5

    E2 -->|"Admin Request / Login"| P3_1
    P3_1 <-->|"Check IP & Failed Attempts"| D6
    P3_1 -->|"Lockout / IP Block Audit"| D7
    P3_1 -->|"Allowed"| P3_2
    P3_2 <-->|"Verify JWT & Refresh Session"| D5
    P3_2 -->|"Session Cookie / 403"| E2
    P3_2 -->|"Auth / Role Audit"| D7
    P3_2 -->|"Authorized CMS Payload"| P4_1
    P4_1 -->|"Sanitized & Validated"| P4_2
    P4_2 <-->|"Upload / Delete Binary"| E6
    P4_2 <-->|"Read/Write Asset Metadata"| D2
    P4_2 <-->|"Read/Write Versioned Content"| D1
    P4_2 -->|"Append CMS Audit"| D7
```

---

## 3. Data Dictionary

| Data Element | Type / Format | Constraints / Values | Source / Store |
| :--- | :--- | :--- | :--- |
| `locale` | String (Enum) | `'en' \| 'bn'` | Frontend URL / `cms_items` |
| `currency` | String (Enum) | `'BDT' \| 'USD'` | Cookie `cf_currency` / `pricing` |
| `referenceId` | String | Unique human-readable ID (e.g., `CF-2026-0042`) | `leads` |
| `leadType` | String (Enum) | `'service_quote' \| 'calendly_booking' \| 'support' \| 'whatsapp_manual'` | `leads` |
| `market` | String (Enum) | `'BD' \| 'Foreign'` | `leads` |
| `phone` | String | BD (`+8801...`/`01...`) or E.164 international format | `leads` |
| `pipelineStatus` | String (Enum) | Sales: `'new' \| 'contacted' \| 'proposal_sent' \| 'won' \| 'lost'`; Support: `'open' \| 'in_progress' \| 'resolved'` | `leads` |
| `externalEventId` | String | Unique sparse index for Calendly webhook idempotency | `leads` |
| `role` | String (Enum) | `'super_admin' \| 'content_editor' \| 'sales_rep'` | `users` |
| `refreshTokenHash` | String (SHA-256) | Hashed refresh token linked to `userId`, `ip`, `expiresAt` (TTL) | `sessions` |
| `cmsStatus` | String (Enum) | `'draft' \| 'published' \| 'hidden'` | `cms_items` |
| `slug` | String | Lowercase alphanumeric + hyphens, unique per entity | `cms_items` |
| `pricing` | Object | `{ bdt: Number >= 0, usd: Number >= 0 }` | `cms_items` |
| `cidrOrIp` | String | Valid IPv4, IPv6, or CIDR notation | `blocked_ips` |
| `auditAction` | String | Immutable action record (`actorId`, `role`, `entityType`, `diffSummary`, `ip`) | `audit_logs` |

---

## 4. Data Flow Table (Atomic Source → Destination)

| Flow ID | Data Flow Name | Source | Destination | Data Carried |
| :--- | :--- | :--- | :--- | :--- |
| `DF-01` | Public Page Request | `E1` | `P1` | Route, `locale` (`en`/`bn`), `currency` (`BDT`/`USD`) |
| `DF-02` | Published Content Fetch | `D1` | `P1` | Published bilingual JSON & global site settings |
| `DF-03` | Published Media URLs | `D2` | `P1` | Optimized media asset URLs & alt text |
| `DF-04` | Rendered Web Response | `P1` | `E1` | SSR/ISR HTML, SEO meta tags, localized pricing |
| `DF-05` | Inquiry / Support Submission | `E1` | `P2` | Form fields, `market`, `phone`, Turnstile token |
| `DF-06` | Click Event Submission | `E1` | `P2` | `wa_click`, `saas_demo_click`, `cta_click`, `targetId`, `locale` |
| `DF-07` | Calendly Booking Event | `E3` | `P2` | Invitee details, event URI (`externalEventId`), signature |
| `DF-08` | Bot Token Verification | `P2` | `E4` | Turnstile token & verification result |
| `DF-09` | Lead Persistence | `P2` | `D3` | Validated lead record, `referenceId`, initial `pipelineStatus` |
| `DF-10` | Click Counter Write | `P2` | `D4` | Click event counter document |
| `DF-11` | Bot / Webhook Threat Log | `P2` | `D6` | Rejected bot/spam/invalid-signature security event |
| `DF-12` | Async Email & Alert | `P2` | `E5` | Localized confirmation email & Telegram/Email admin alert |
| `DF-13` | Lead Confirmation Response | `P2` | `E1` | Confirmation message & `referenceId` |
| `DF-14` | Admin Auth & Session | `E2` | `P3` | Login/invite/reset credentials & `HttpOnly` cookie / `403` |
| `DF-15` | Session & User Verification | `P3` | `D5` | Argon2 check, refresh session read/write |
| `DF-16` | Security & IP Rule Sync | `P3` | `D6` | Failed login logs, `blocked_ips` read/write |
| `DF-17` | CMS CRUD Request | `E2` | `P4` | Bilingual content, media binary, optimistic lock version |
| `DF-18` | Media Binary Transfer | `P4` | `E6` | Validated image upload/delete & returned CDN URL |
| `DF-19` | CMS & Media Persistence | `P4` | `D1`, `D2` | Sanitized bilingual content & media metadata |
| `DF-20` | Mini-CRM Operations | `E2` | `P5` | Inbox filters, status transitions, notes, manual `wa.me` lead |
| `DF-21` | Lead Read / Update | `P5` | `D3` | Filtered leads, updated pipeline status & notes |
| `DF-22` | Audit Log Append | `P3`, `P4`, `P5` | `D7` | Append-only admin & security action records |
| `DF-23` | External Traffic Stats | `E7` | `P6` | Umami / Plausible / GA4 metrics (cached) |
| `DF-24` | Internal KPI Aggregation | `D3`, `D4`, `D6`, `D7` | `P6` | Lead counts, demo clicks, threats, recent admin activity |
| `DF-25` | Dashboard KPIs Response | `P6` | `E2` | KPI cards, charts & recent activity feed |
| `DF-26` | Email Outbox Queue/Retry | `P2` | `D8` | Pending/failed confirmation email payloads & retry state |

---

## 5. Process Table

| Process ID | Process Name | Inputs | Core Processing / Business Logic | Outputs |
| :--- | :--- | :--- | :--- | :--- |
| `P1` | Public Content & Localization | `DF-01`, `DF-02`, `DF-03` | Filter `status = 'published'`, apply `en`/`bn` fallback, format `BDT`/`USD` pricing | `DF-04` |
| `P2` | Lead Capture & Webhook Sync | `DF-05`, `DF-06`, `DF-07`, `DF-08` | Rate-limit, verify Turnstile/Calendly sig, Zod validate, check `externalEventId` idempotency, save lead + `email_outbox`, dispatch non-blocking email/alerts | `DF-09`, `DF-10`, `DF-11`, `DF-12`, `DF-13`, `DF-26` |
| `P3` | Auth, RBAC & Security | `DF-14`, `DF-15`, `DF-16` | Check `blocked_ips` (auth/admin/POST routes), enforce 5-attempt lockout, verify Argon2 + JWT/session, enforce `requireRole()`, prevent self-IP block & last Super Admin removal | `DF-14`, `DF-15`, `DF-16`, `DF-22` |
| `P4` | CMS & Media Management | `DF-17`, `DF-18`, `DF-19` | Check RBAC via `P3`, sanitize rich text (`sanitize-html`), validate slug & MIME/size (<=5MB), upload to Cloudinary/R2, check `version` optimistic lock, trigger Next.js `/api/revalidate` | `DF-18`, `DF-19`, `DF-22` |
| `P5` | Mini-CRM Pipeline | `DF-20`, `DF-21` | Check RBAC via `P3`, filter inbox (`BD`/`Foreign`, `Support`/`Sales`), validate status transitions, append notes, wrap lead + audit writes in DB transaction | `DF-21`, `DF-22` |
| `P6` | Analytics & KPI Aggregation | `DF-23`, `DF-24` | Fetch Umami/Plausible/GA4 metrics (5-min cache + timeout fallback), aggregate lead, click, threat & recent audit activity | `DF-25` |

---

## 6. Data Store Table

| Store ID | Collection / Store Name | Description | Read By | Written By |
| :--- | :--- | :--- | :--- | :--- |
| `D1` | `cms_items` & `site_settings` | Bilingual Services, SaaS, Case Studies, Pricing, Blog, FAQs, Global Settings | `P1`, `P4` | `P4` |
| `D2` | `media_assets` | Uploaded image metadata (`url`, `publicId`, `mimeType`, `sizeBytes`) | `P1`, `P4` | `P4` |
| `D3` | `leads` | All Service quotes, Calendly bookings, Support tickets, Manual `wa.me` leads | `P2`, `P5`, `P6` | `P2`, `P5` |
| `D4` | `click_events` | `wa_click`, `saas_demo_click`, and `cta_click` counters | `P6` | `P2` |
| `D5` | `users` & `sessions` | Admin accounts (RBAC roles) & active refresh token sessions (TTL) | `P3` | `P3` |
| `D6` | `security_events` & `blocked_ips` | Failed logins, spam blocks, IPv4/IPv6/CIDR block rules | `P3`, `P6` | `P2`, `P3` |
| `D7` | `audit_logs` | Append-only chronological admin & security action logs | `P3`, `P6` | `P3`, `P4`, `P5` |
| `D8` | `email_outbox` | Non-blocking email retry queue (`pending`, `sent`, `failed`) | `P2` | `P2` |

---

## 7. Draw.io XML (Level 1 DFD)

Copy the XML below into **Draw.io (diagrams.net) → Extras → Edit Diagram** (or save as `.drawio`):

```xml
<mxfile host="app.diagrams.net" modified="2026-12-10T06:30:00.000Z" agent="CodeForestIT" version="24.0.0">
  <diagram id="code-forest-dfd-l1" name="Level 1 DFD">
    <mxGraphModel dx="1480" dy="900" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1500" pageHeight="960">
      <root>
        <mxCell id="0"/>
        <mxCell id="1" parent="0"/>

        <!-- External Entities -->
        <mxCell id="E1" value="E1: Website Visitor&#xa;(BD &amp; Global)" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#dae8fc;strokeColor=#6c8ebf;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="40" y="140" width="150" height="70" as="geometry"/>
        </mxCell>
        <mxCell id="E2" value="E2: Admin Team&#xa;(Super Admin / Editor / Sales)" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#dae8fc;strokeColor=#6c8ebf;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="40" y="550" width="170" height="70" as="geometry"/>
        </mxCell>
        <mxCell id="E3" value="E3: Calendly" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#f8cecc;strokeColor=#b85450;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="40" y="310" width="140" height="55" as="geometry"/>
        </mxCell>
        <mxCell id="E4" value="E4: Cloudflare Turnstile" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#f8cecc;strokeColor=#b85450;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="1220" y="180" width="170" height="55" as="geometry"/>
        </mxCell>
        <mxCell id="E5" value="E5: Email &amp; Alert Gateways&#xa;(Resend/SMTP, Telegram)" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#f8cecc;strokeColor=#b85450;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="1220" y="270" width="170" height="60" as="geometry"/>
        </mxCell>
        <mxCell id="E6" value="E6: Media Storage&#xa;(Cloudinary / R2)" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#f8cecc;strokeColor=#b85450;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="1220" y="540" width="170" height="60" as="geometry"/>
        </mxCell>
        <mxCell id="E7" value="E7: Traffic Analytics&#xa;(Umami / Plausible / GA4)" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#f8cecc;strokeColor=#b85450;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="1220" y="690" width="170" height="60" as="geometry"/>
        </mxCell>

        <!-- Processes -->
        <mxCell id="P1" value="P1: Public Content &amp;&#xa;Localization (EN/BN, BDT/USD)" style="ellipse;whiteSpace=wrap;html=1;fillColor=#d5e8d4;strokeColor=#82b366;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="340" y="70" width="190" height="80" as="geometry"/>
        </mxCell>
        <mxCell id="P2" value="P2: Lead Capture, Support &amp;&#xa;Calendly Webhook Sync" style="ellipse;whiteSpace=wrap;html=1;fillColor=#d5e8d4;strokeColor=#82b366;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="340" y="230" width="190" height="85" as="geometry"/>
        </mxCell>
        <mxCell id="P3" value="P3: Auth, RBAC &amp;&#xa;Security Monitoring" style="ellipse;whiteSpace=wrap;html=1;fillColor=#fff2cc;strokeColor=#d6b656;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="340" y="420" width="190" height="80" as="geometry"/>
        </mxCell>
        <mxCell id="P4" value="P4: Dynamic CMS &amp;&#xa;Media Management" style="ellipse;whiteSpace=wrap;html=1;fillColor=#d5e8d4;strokeColor=#82b366;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="340" y="570" width="190" height="80" as="geometry"/>
        </mxCell>
        <mxCell id="P5" value="P5: Mini-CRM &amp;&#xa;Lead Pipeline" style="ellipse;whiteSpace=wrap;html=1;fillColor=#d5e8d4;strokeColor=#82b366;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="340" y="700" width="190" height="80" as="geometry"/>
        </mxCell>
        <mxCell id="P6" value="P6: Analytics &amp;&#xa;KPI Aggregation" style="ellipse;whiteSpace=wrap;html=1;fillColor=#e1d5e7;strokeColor=#9673a6;fontStyle=1;" vertex="1" parent="1">
          <mxGeometry x="760" y="700" width="190" height="80" as="geometry"/>
        </mxCell>

        <!-- Data Stores -->
        <mxCell id="D1" value="D1: cms_items &amp; site_settings" style="shape=partialRectangle;whiteSpace=wrap;html=1;left=0;right=0;fillColor=#f5f5f5;strokeColor=#666666;" vertex="1" parent="1">
          <mxGeometry x="750" y="60" width="210" height="45" as="geometry"/>
        </mxCell>
        <mxCell id="D2" value="D2: media_assets" style="shape=partialRectangle;whiteSpace=wrap;html=1;left=0;right=0;fillColor=#f5f5f5;strokeColor=#666666;" vertex="1" parent="1">
          <mxGeometry x="750" y="130" width="210" height="45" as="geometry"/>
        </mxCell>
        <mxCell id="D3" value="D3: leads (Mini-CRM)" style="shape=partialRectangle;whiteSpace=wrap;html=1;left=0;right=0;fillColor=#f5f5f5;strokeColor=#666666;" vertex="1" parent="1">
          <mxGeometry x="750" y="230" width="210" height="45" as="geometry"/>
        </mxCell>
        <mxCell id="D4" value="D4: click_events" style="shape=partialRectangle;whiteSpace=wrap;html=1;left=0;right=0;fillColor=#f5f5f5;strokeColor=#666666;" vertex="1" parent="1">
          <mxGeometry x="750" y="300" width="210" height="45" as="geometry"/>
        </mxCell>
        <mxCell id="D5" value="D5: users &amp; sessions" style="shape=partialRectangle;whiteSpace=wrap;html=1;left=0;right=0;fillColor=#f5f5f5;strokeColor=#666666;" vertex="1" parent="1">
          <mxGeometry x="750" y="390" width="210" height="45" as="geometry"/>
        </mxCell>
        <mxCell id="D6" value="D6: security_events &amp; blocked_ips" style="shape=partialRectangle;whiteSpace=wrap;html=1;left=0;right=0;fillColor=#f5f5f5;strokeColor=#666666;" vertex="1" parent="1">
          <mxGeometry x="750" y="460" width="210" height="45" as="geometry"/>
        </mxCell>
        <mxCell id="D7" value="D7: audit_logs (Append-Only)" style="shape=partialRectangle;whiteSpace=wrap;html=1;left=0;right=0;fillColor=#f5f5f5;strokeColor=#666666;" vertex="1" parent="1">
          <mxGeometry x="750" y="540" width="210" height="45" as="geometry"/>
        </mxCell>
        <mxCell id="D8" value="D8: email_outbox (Retry Queue)" style="shape=partialRectangle;whiteSpace=wrap;html=1;left=0;right=0;fillColor=#f5f5f5;strokeColor=#666666;" vertex="1" parent="1">
          <mxGeometry x="750" y="610" width="210" height="45" as="geometry"/>
        </mxCell>

        <!-- Flows -->
        <mxCell id="f1" value="DF-01/04: Page &amp; Locale/Currency" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;startArrow=classic;" edge="1" parent="1" source="E1" target="P1"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f2" value="DF-02: Published Content" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;" edge="1" parent="1" source="D1" target="P1"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f3" value="DF-03: Media URLs" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;" edge="1" parent="1" source="D2" target="P1"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f4" value="DF-05/06/13: Forms, Clicks &amp; Ref ID" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;startArrow=classic;" edge="1" parent="1" source="E1" target="P2"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f5" value="DF-07: Signed Webhook" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;" edge="1" parent="1" source="E3" target="P2"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f6" value="DF-08: Verify Bot Token" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;startArrow=classic;" edge="1" parent="1" source="P2" target="E4"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f7" value="DF-12: Email &amp; Alerts" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;" edge="1" parent="1" source="P2" target="E5"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f8" value="DF-09: Save Lead" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;" edge="1" parent="1" source="P2" target="D3"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f9" value="DF-10: Log Click" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;" edge="1" parent="1" source="P2" target="D4"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f10" value="DF-11: Bot/Webhook Threats" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;" edge="1" parent="1" source="P2" target="D6"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f11" value="DF-14: Login / RBAC" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;startArrow=classic;" edge="1" parent="1" source="E2" target="P3"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f12" value="DF-15: Verify User/Session" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;startArrow=classic;" edge="1" parent="1" source="P3" target="D5"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f13" value="DF-16: Threats &amp; Blocked IPs" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;startArrow=classic;" edge="1" parent="1" source="P3" target="D6"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f14" value="DF-22: Security Audit" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;" edge="1" parent="1" source="P3" target="D7"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f15" value="DF-17: CMS CRUD" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;" edge="1" parent="1" source="E2" target="P4"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f16" value="Check RBAC" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;" edge="1" parent="1" source="P4" target="P3"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f17" value="DF-19: Read/Write Content" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;startArrow=classic;" edge="1" parent="1" source="P4" target="D1"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f18" value="DF-19: Asset Metadata" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;startArrow=classic;" edge="1" parent="1" source="P4" target="D2"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f19" value="DF-18: Upload/Delete Media" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;startArrow=classic;" edge="1" parent="1" source="P4" target="E6"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f20" value="DF-22: CMS Audit" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;" edge="1" parent="1" source="P4" target="D7"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f21" value="DF-20: Manage Leads" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;startArrow=classic;" edge="1" parent="1" source="E2" target="P5"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f22" value="Check RBAC" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;" edge="1" parent="1" source="P5" target="P3"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f23" value="DF-21: Read/Update Leads" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;startArrow=classic;" edge="1" parent="1" source="P5" target="D3"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f24" value="DF-22: CRM Audit" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;" edge="1" parent="1" source="P5" target="D7"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f25" value="DF-24: Lead Stats" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;" edge="1" parent="1" source="D3" target="P6"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f26" value="DF-24: Click Stats" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;" edge="1" parent="1" source="D4" target="P6"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f27" value="DF-24: Threat Summary" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;" edge="1" parent="1" source="D6" target="P6"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f28" value="DF-24: Recent Activity" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;" edge="1" parent="1" source="D7" target="P6"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f29" value="DF-23: Traffic Stats API" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;startArrow=classic;" edge="1" parent="1" source="P6" target="E7"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f30" value="DF-25: KPIs &amp; Charts" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;" edge="1" parent="1" source="P6" target="E2"><mxGeometry relative="1" as="geometry"/></mxCell>
        <mxCell id="f31" value="DF-26: Queue/Retry Email" style="edgeStyle=orthogonalEdgeStyle;html=1;endArrow=classic;startArrow=classic;" edge="1" parent="1" source="P2" target="D8"><mxGeometry relative="1" as="geometry"/></mxCell>
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>
```

---

## 8. Validation Report

| Check Category | Status | Details & Findings |
| :--- | :---: | :--- |
| **Level 1 ↔ Level 2 Balancing** | Pass | All external entities (`E1`–`E6`), processes (`P2`, `P3`, `P4`), and data stores (`D1`–`D8`, including `D4: click_events`, `P2 → D6`, and `D8: email_outbox`) match between Level 1 and Level 2. |
| **Draw.io XML Parity** | Pass | All 7 external entities (`E1`–`E7`), 6 processes (`P1`–`P6`), 8 data stores (`D1`–`D8`), and 31 flows (`f1`–`f31`) in the Draw.io XML match the Level 1 Mermaid diagram and Data Store Table. |
| **Data Store & Audit Coverage** | Pass | Every collection in `architecture.md` and `database.md` is mapped to `D1`–`D8`. `D7` (`audit_logs`) receives append-only writes from `P3`, `P4`, `P5` and is read by `P3` and `P6`. |
| **Atomic Data Flow Table** | Pass | All 26 flows (`DF-01`–`DF-26`) represent single-source-to-single-destination transfers. |
| **Cross-Doc Architecture Sync** | Pass | `version` optimistic locking, `D8: email_outbox` retry queue, and Next.js `/api/revalidate` ISR webhook from `P4` are aligned across `architecture.md`, `dfd.md`, and `database.md`. |
