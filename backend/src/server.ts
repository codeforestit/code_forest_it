import { env } from './config/env';
import { connectDB, disconnectDB } from './config/db';
import { createApp } from './app';
import { notificationService } from './services/notification.service';

async function bootstrap() {
  await connectDB();

  const app = createApp();
  const port = env.PORT;

  const server = app.listen(port, () => {
    console.log(`🚀 Code Forest IT Backend listening on port ${port} (${env.NODE_ENV})`);
    notificationService.startOutboxWorker(60_000);
  });

  const shutdown = async (signal: string) => {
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

bootstrap().catch((err) => {
  console.error('❌ Failed to start server:', err);
  process.exit(1);
});
