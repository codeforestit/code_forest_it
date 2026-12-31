const fs = require('fs');
const path = require('path');
const { createServer } = require('http');
const { parse } = require('url');

if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'production';
}

// 1. Load environment variables from root .env or backend/.env (cPanel UI vars take priority)
const dotenvPath = path.join(__dirname, 'backend', 'node_modules', 'dotenv');
const nextPath = path.join(__dirname, 'frontend', 'node_modules', 'next');
const backendAppPath = path.join(__dirname, 'backend', 'dist', 'app.js');
const frontendBuildIdPath = path.join(__dirname, 'frontend', '.next', 'BUILD_ID');

if (!fs.existsSync(dotenvPath) || !fs.existsSync(nextPath)) {
  console.error('❌ Dependencies missing on server. Run `npm run install:prod` in cPanel Terminal first.');
  process.exit(1);
}
if (!fs.existsSync(backendAppPath) || !fs.existsSync(frontendBuildIdPath)) {
  console.error('❌ Build artifacts missing (backend/dist or frontend/.next). Run `npm run build` or redeploy.');
  process.exit(1);
}

const dotenv = require(dotenvPath);
const rootEnvPath = path.join(__dirname, '.env');
const backendEnvPath = path.join(__dirname, 'backend', '.env');
if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
} else if (fs.existsSync(backendEnvPath)) {
  dotenv.config({ path: backendEnvPath });
}

const next = require(nextPath);
const { createApp } = require('./backend/dist/app');
const { connectDB, disconnectDB, getDbStatus } = require('./backend/dist/config/db');
const { notificationService } = require('./backend/dist/services/notification.service');

const dev = process.env.NODE_ENV !== 'production';
const port = Number(process.env.PORT) || 3000;

const expressApp = createApp();
const nextApp = next({
  dev,
  dir: path.join(__dirname, 'frontend'),
});
const handle = nextApp.getRequestHandler();

let dbConnectPromise = null;
let dbConnected = false;

function ensureDbConnected() {
  if (dbConnected || getDbStatus() === 'connected') {
    dbConnected = true;
    return Promise.resolve();
  }
  if (!dbConnectPromise) {
    dbConnectPromise = connectDB()
      .then(() => {
        dbConnected = true;
        notificationService.startOutboxWorker(60_000);
      })
      .catch((err) => {
        dbConnectPromise = null;
        console.error('❌ MongoDB Atlas connection failed:', err?.message || err);
        throw err;
      });
  }
  return dbConnectPromise;
}

// Prepare Next.js and connect MongoDB in parallel without blocking server.listen()
const nextReadyPromise = nextApp.prepare().catch((err) => {
  console.error('❌ Next.js prepare failed:', err);
  throw err;
});
void ensureDbConnected().catch(() => undefined);

const server = createServer(async (req, res) => {
  try {
    const parsedUrl = parse(req.url || '/', true);
    const pathname = parsedUrl.pathname || '/';

    // Respond immediately on /health so Passenger/uptime probes never hang
    if (pathname === '/health') {
      return expressApp(req, res);
    }

    // Route Express API (ensure MongoDB connection is ready)
    if (pathname.startsWith('/api/v1')) {
      try {
        await ensureDbConnected();
      } catch {
        res.statusCode = 503;
        res.setHeader('Content-Type', 'application/json');
        return res.end(
          JSON.stringify({
            success: false,
            error: {
              code: 'SERVICE_UNAVAILABLE',
              message: 'Database connection is unavailable. Check MONGODB_URI and Atlas IP whitelist.',
            },
          }),
        );
      }
      return expressApp(req, res);
    }

    // Route all public pages, /admin, /api/revalidate, and static assets to Next.js
    await nextReadyPromise;
    return handle(req, res, parsedUrl);
  } catch (err) {
    console.error('❌ Request handling error:', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'text/plain');
      res.end('Internal Server Error');
    }
  }
});

// Listen immediately so cPanel Phusion Passenger binds cleanly without startup timeouts
server.listen(port, () => {
  const addr = server.address();
  if (addr && typeof addr === 'object' && addr.port) {
    process.env.INTERNAL_API_ORIGIN = `http://127.0.0.1:${addr.port}`;
  }
  console.log(`🚀 Code Forest IT (Combined App) listening on port ${port} (${process.env.NODE_ENV})`);
});

const shutdown = async (signal) => {
  console.log(`\n${signal} received. Shutting down gracefully...`);
  notificationService.stopOutboxWorker();
  server.close(async () => {
    await disconnectDB().catch(() => undefined);
    process.exit(0);
  });
};

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
