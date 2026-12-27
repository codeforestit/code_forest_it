# cPanel Shared Hosting + GitHub Deployment Guide: Code Forest IT

**Target Environment:** cPanel Shared Hosting (CloudLinux Node.js Selector / Phusion Passenger)  
**Deployment Source:** GitHub Monorepo (`backend/` + `frontend/`)

---

## 1. Monorepo Structure (cPanel-Ready)

```text
code-forest-it/
├── backend/                 # Express.js Layered Monolith -> api.yourdomain.com
│   ├── server.js            # Passenger entrypoint (loads dist/server.js)
│   ├── tmp/restart.txt      # Touch to restart Express Passenger app
│   ├── src/
│   └── package.json
├── frontend/                # Next.js App Router -> yourdomain.com
│   ├── server.js            # Passenger entrypoint (custom Next.js server)
│   ├── tmp/restart.txt      # Touch to restart Next.js Passenger app
│   ├── src/
│   └── package.json
├── .cpanel.yml              # cPanel Git™ Version Control deployment tasks
└── .github/workflows/       # Optional GitHub Actions CI/CD (recommended for low-RAM cPanel)
```

---

## 2. Critical cPanel Shared Hosting Adjustments

1. **Express `trust proxy` (Mandatory):**
   * cPanel Apache/Nginx proxies requests to Node.js Passenger. Without `app.set('trust proxy', 1)`, `req.ip` will always be `127.0.0.1`, breaking `rateLimiter`, `ipBlockMiddleware`, and `SecurityEvent` IP logs.
2. **Dynamic `PORT` via Phusion Passenger:**
   * Both `backend/server.js` and `frontend/server.js` must listen on `process.env.PORT || <defaultPort>` and never hardcode ports.
3. **Subdomain Cookie Sharing (`yourdomain.com` ↔ `api.yourdomain.com`):**
   * Set `COOKIE_DOMAIN=.yourdomain.com` in production so `HttpOnly`, `Secure`, `SameSite=Lax` auth cookies work seamlessly across frontend and API subdomains.
4. **Reliable `EmailOutbox` Retries on Shared Hosting:**
   * Passenger may sleep idle Node.js processes. Expose `POST /api/v1/internal/cron/email-outbox` (protected by `CRON_SECRET` header) and schedule a **cPanel Cron Job** every 5 minutes:
     ```bash
     curl -s -X POST https://api.yourdomain.com/api/v1/internal/cron/email-outbox -H "x-cron-secret: YOUR_CRON_SECRET" > /dev/null
     ```
5. **Memory-Safe Next.js Builds:**
   * Shared hosting often limits RAM (`1–2 GB`). Either:
     * **Recommended:** Build `backend/` & `frontend/` in **GitHub Actions** and deploy compiled artifacts (`dist/`, `.next/`) to cPanel via SFTP/FTP (`SamKirkland/FTP-Deploy-Action`), **OR**
     * **Direct cPanel Git™ Pull:** Run `NODE_OPTIONS="--max-old-space-size=1024" npm run build` in `.cpanel.yml` and trigger `touch tmp/restart.txt`.

---

## 3. Passenger Entrypoint Wrappers

### `backend/server.js`
```javascript
// Phusion Passenger entrypoint for Express.js
require('./dist/server.js');
```

### `frontend/server.js`
```javascript
const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();
const port = process.env.PORT || 3000;

app.prepare().then(() => {
  createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    handle(req, res, parsedUrl);
  }).listen(port, () => {
    console.log(`> Next.js ready on port ${port}`);
  });
});
```

---

## 4. `.cpanel.yml` (For cPanel Git™ Version Control)

Place `.cpanel.yml` in the repository root. After pulling from GitHub in cPanel, click **Deploy HEAD Commit**:

```yaml
---
deployment:
  tasks:
    - export DEPLOYPATH=/home/<CPANEL_USER>/code-forest-it
    - /bin/mkdir -p $DEPLOYPATH/backend/tmp $DEPLOYPATH/frontend/tmp
    - /bin/cp -R backend/* $DEPLOYPATH/backend/
    - /bin/cp -R frontend/* $DEPLOYPATH/frontend/
    - cd $DEPLOYPATH/backend && npm ci --omit=dev && npm run build && touch tmp/restart.txt
    - cd $DEPLOYPATH/frontend && npm ci && NODE_OPTIONS="--max-old-space-size=1024" npm run build && touch tmp/restart.txt
```

---

## 5. cPanel Setup Checklist

1. **cPanel → Setup Node.js App (Backend):**
   * App Root: `code-forest-it/backend` · App URL: `api.yourdomain.com` · Startup File: `server.js` · Node Version: `20.x`.
   * Add all `backend` env vars (`MONGODB_URI`, `JWT_ACCESS_SECRET`, `COOKIE_DOMAIN=.yourdomain.com`, `CRON_SECRET`, etc.) in the cPanel UI.
2. **cPanel → Setup Node.js App (Frontend):**
   * App Root: `code-forest-it/frontend` · App URL: `yourdomain.com` · Startup File: `server.js` · Node Version: `20.x`.
   * Add `NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api/v1`, `REVALIDATE_SECRET`, etc.
3. **SSL (AutoSSL):** Enable SSL on both `yourdomain.com` and `api.yourdomain.com`.
4. **MongoDB Atlas Network Access:** Whitelist your cPanel server's outbound IP (or `0.0.0.0/0` if cPanel IP is dynamic, protected by strong Atlas user credentials).
