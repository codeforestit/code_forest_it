const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const path = require('path');

const dev = false;
const port = process.env.PORT || 3000;

// 1. Apnar Express Backend load korun
const { createApp } = require('./backend/dist/app');
const db = require('./backend/dist/config/db');
const expressApp = createApp();

// 2. Apnar Next.js Frontend load korun
const nextApp = next({
    dev,
    dir: path.join(__dirname, 'frontend'),
});
const handle = nextApp.getRequestHandler();

async function start() {
    // MongoDB connect (function name jodi connectDB / connectDb hoy)
    const connectFn = db.connectDB || db.connectDb || db.default;
    if (typeof connectFn === 'function') {
        await connectFn();
    }

    await nextApp.prepare();

    createServer((req, res) => {
        const parsedUrl = parse(req.url, true);
        const pathname = parsedUrl.pathname || '';

        // /api/v1 ebong /health Backend handle korbe
        if (pathname.startsWith('/api/v1') || pathname === '/health') {
            return expressApp(req, res);
        }

        // Baki shob page Next.js handle korbe
        return handle(req, res, parsedUrl);
    }).listen(port, () => {
        console.log(`> Server ready on port ${port}`);
    });
}

start().catch((err) => {
    console.error('Server start error:', err);
    process.exit(1);
});