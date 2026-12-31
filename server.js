const fs = require('fs');
const path = require('path');
const { createServer } = require('http');
const { parse } = require('url');

if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'production';
}

// 1. Load environment variables from root .env or backend/.env (cPanel UI vars take priority)
const dotenv = require(path.join(__dirname, 'backend', 'node_modules', 'dotenv'));
const rootEnvPath = path.join(__dirname, '.env');
const backendEnvPath = path.join(__dirname, 'backend', '.env');
if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
} else if (fs.existsSync(backendEnvPath)) {
  dotenv.config({ path: backendEnvPath });
}

const next = require(path.join(__dirname, 'frontend', 'node_modules', 'next'));
const { createApp } = require('./backend/dist/app');
const { connectDB, disconnectDB } = require('./backend/dist/config/db');
const { notificationService } = require('./backend/dist/services/notification.service');

const dev = process.env.NODE_ENV !== 'production';
const port = Number(process.env.PORT) || 3000;

const expressApp = createApp();
const nextApp = next({
  dev,
  dir: path.join(__dirname, 'frontend'),
});
const handle = nextApp.getRequestHandler();

async function start() {
  await connectDB();
  await nextApp.prepare();

  const server = createServer((req, res) => {
    const parsedUrl = parse(req.url || '/', true);
    const pathname = parsedUrl.pathname || '/';

    // Route Express API & health check
    if (pathname.startsWith('/api/v1') || pathname === '/health') {
      return expressApp(req, res);
    }

    // Route all public pages, /admin, /api/revalidate, and static assets to Next.js
    return handle(req, res, parsedUrl);
  });

  server.listen(port, () => {
    console.log(`🚀 Code Forest IT (Combined App) ready on port ${port} (${process.env.NODE_ENV})`);
    notificationService.startOutboxWorker(60_000);
  });

  const shutdown = async (signal) => {
    console.log(`\n${signal} received. Shutting down gracefully...`);
    notificationService.stopOutboxWorker();
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('❌ Combined server start error:', err);
  process.exit(1);
});
