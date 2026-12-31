# cPanel Shared Hosting Deployment Guide (Option A — Single Node.js App)

This guide covers deploying **Code Forest IT** as a **single combined Node.js application** (`server.js` at the repository root) on cPanel Shared Hosting (Phusion Passenger). Using one Node.js application minimizes RAM/CPU overhead, serves Next.js + Express API from the same domain (avoiding cross-origin cookie headaches), and runs seamlessly on standard Node.js Selector plans.

---

## 1. Architecture Overview

- **Entrypoint:** [`server.js`](../server.js) at the monorepo root
- **Routing:**
  - `/health` and `/api/v1/*` -> Express backend (`backend/dist/app.js`)
  - All other routes (`/en/*`, `/bn/*`, `/admin/*`, `/_next/*`, `/api/revalidate`) -> Next.js frontend (`frontend/.next`)
- **Database:** MongoDB Atlas (M0 free tier or dedicated cluster)
- **Media:** Cloudinary (or Cloudflare R2)
- **Email:** cPanel SMTP (`mail.yourdomain.com`) + non-blocking Email Outbox worker (plus optional cPanel Cron trigger)

---

## 2. Step-by-Step cPanel Setup

### Step 1: Create Email & Prepare MongoDB Atlas
1. In **cPanel -> Email Accounts**, create your sender email (e.g. `noreply@yourdomain.com`).
2. In **MongoDB Atlas -> Network Access**, whitelist your cPanel server's outbound IP (or temporarily `0.0.0.0/0` if shared hosting uses rotating outbound IPs).
3. Ensure your `MONGODB_URI` includes the database name before query parameters, e.g.:
   `mongodb+srv://user:pass@cluster.mongodb.net/code_forest_it?retryWrites=true&w=majority`

### Step 2: Deploy Code via Git Version Control (or FTP/ZIP)
1. In **cPanel -> Git™ Version Control**, clone this repository to a folder outside `public_html` (for example `/home/<cpanel_user>/repositories/code_forest_it`).
2. `.cpanel.yml` automatically deploys the single-app bundle into `$HOME/code-forest-it`:
   - Installs dependencies across root, `backend/`, and `frontend/`
   - Compiles TypeScript (`backend/dist`)
   - Builds Next.js (`frontend/.next`) with `NEXT_PUBLIC_API_URL=/api/v1`
   - Prunes devDependencies to keep disk & RAM usage low
   - Touches `$HOME/code-forest-it/tmp/restart.txt`

> Note: If cPanel shared RAM is very low (1 GB), you can also build locally or via GitHub Actions and upload the built artifacts instead of running `next build` on cPanel.

### Step 3: Create the Single Node.js App in cPanel
1. Open **cPanel -> Setup Node.js App -> Create Application**.
2. Configure:
   - **Node.js version:** `20.x` (or `22.x`)
   - **Application mode:** `Production`
   - **Application root:** `code-forest-it` (or wherever your deployed folder lives)
   - **Application URL:** `yourdomain.com` (select your primary domain)
   - **Application startup file:** `server.js`
3. Click **Create**.

### Step 4: Set Environment Variables
Copy values from [`.env.example`](../.env.example) into cPanel Node.js App **Environment Variables** (or upload a root `.env` file inside `code-forest-it/.env`). Required values:
- `NODE_ENV=production`
- `MONGODB_URI=...` (must include database name!)
- `JWT_ACCESS_SECRET=...` (64-char random hex)
- `JWT_REFRESH_SECRET=...` (different 64-char random hex)
- `FRONTEND_URL=https://yourdomain.com`
- `NEXT_PUBLIC_SITE_URL=https://yourdomain.com`
- `NEXT_PUBLIC_API_URL=/api/v1`
- `CORS_ORIGINS=https://yourdomain.com,https://www.yourdomain.com`
- `COOKIE_DOMAIN=` (leave empty for same-origin single app, or `.yourdomain.com` if sharing across subdomains)
- `REVALIDATE_SECRET=...` (random secret string)
- `CRON_SECRET=...` (random secret string)
- `SMTP_HOST=mail.yourdomain.com`
- `SMTP_PORT=465`
- `SMTP_USER=noreply@yourdomain.com`
- `SMTP_PASS=<cpanel_email_password>`
- `EMAIL_FROM=Code Forest IT <noreply@yourdomain.com>`
- `CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>` (do NOT duplicate `CLOUDINARY_URL=` inside the value)
- `TURNSTILE_SECRET_KEY=...` & `NEXT_PUBLIC_TURNSTILE_SITE_KEY=...`
- `SEED_ADMIN_EMAIL=...` & `SEED_ADMIN_PASSWORD=...`

### Step 5: Install Production Runtime Dependencies & Seed
If deploying pre-built files via **GitHub Actions FTP** (`node_modules` is excluded for fast ~1-2 min uploads), run once in **cPanel Terminal** (inside the Node.js virtual environment, and repeat only when `package.json` dependencies change):
```bash
npm run install:prod
```

Then seed MongoDB Atlas production indexes + initial `super_admin` once:
```bash
npm run seed
```
This connects to MongoDB Atlas, syncs all production schema indexes (`mongoose.syncIndexes()`), and idempotently creates your initial `super_admin` user + default global `SiteSettings`.

### Step 6: Restart & Verify
1. Click **Restart** in cPanel -> Setup Node.js App.
2. Verify:
   - `https://yourdomain.com/health` returns `200 OK` with `"db": "connected"`
   - `https://yourdomain.com/en` and `https://yourdomain.com/bn` render properly
   - `https://yourdomain.com/admin/login` signs in with your seeded `super_admin` credentials

---

## 3. Optional cPanel Cron Job for Email Outbox Retries

Phusion Passenger may sleep idle Node processes when there is low traffic. To guarantee pending `EmailOutbox` retries still send every 5 minutes, add a job in **cPanel -> Cron Jobs** (`*/5 * * * *`):

```bash
curl -s -X POST "https://yourdomain.com/api/v1/internal/cron/email-outbox" -H "x-cron-secret: YOUR_CRON_SECRET" > /dev/null 2>&1
```
