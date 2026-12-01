import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load root .env first, then backend/.env (existing values win).
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const { default: app } = await import('./app.js');
const { connectDB } = await import('./config/db.js');

const PORT = Number(process.env.PORT) || 5000;
const PORT_ATTEMPTS = 10;

/**
 * Listen on PORT, or the next free port if it is taken (e.g. macOS AirPlay
 * Receiver owns 5000). Keeps startup crash-free regardless of environment.
 */
function listenWithFallback(port, attemptsLeft) {
  return new Promise((resolve, reject) => {
    const server = app.listen(port, () => {
      console.log(`[server] listening on http://localhost:${port}`);
      resolve(server);
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE' && attemptsLeft > 0) {
        console.warn(`[server] port ${port} in use, trying ${port + 1}`);
        listenWithFallback(port + 1, attemptsLeft - 1).then(resolve, reject);
      } else {
        reject(err);
      }
    });
  });
}

async function start() {
  await connectDB();
  const server = await listenWithFallback(PORT, PORT_ATTEMPTS);

  const shutdown = async (signal) => {
    console.log(`[server] ${signal} received, shutting down`);
    server.close(async () => {
      const { disconnectDB } = await import('./config/db.js');
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('[server] failed to start:', err);
  process.exit(1);
});
