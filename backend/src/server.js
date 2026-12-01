import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { createApp } from './app.js';

async function startServer() {
  try {
    await connectDatabase();
    const app = createApp();

    const server = app.listen(env.port, () => {
      console.info(
        `[Fullness Labs Backend] Listening on http://localhost:${env.port} (${env.nodeEnv})`
      );
    });

    const shutdown = async (signal) => {
      console.info(`\n[Fullness Labs Backend] Received ${signal}. Closing server...`);
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('[Fullness Labs Backend] Failed to start:', error);
    process.exit(1);
  }
}

startServer();
