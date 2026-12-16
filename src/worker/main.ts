import 'reflect-metadata';
import { Logger, Type } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { WORKER_GROUPS, WorkerGroupName } from './worker.config';
import { WorkerModule } from './worker.module';

/**
 * Worker process entry point, separate from the API (src/main.ts).
 * PM2 sets WORKER_GROUP to a key of WORKER_GROUPS. Without it (npm run start:worker:dev)
 * the process consumes every queue.
 */
async function bootstrap() {
  const logger = new Logger('Worker');
  const group = process.env.WORKER_GROUP as WorkerGroupName | undefined;
  if (group !== undefined && !(group in WORKER_GROUPS)) {
    throw new Error(`Unknown WORKER_GROUP "${group}". Known: ${Object.keys(WORKER_GROUPS).join(', ')}`);
  }
  const queues: Type[] = group
    ? WORKER_GROUPS[group]
    : [...new Set(Object.values(WORKER_GROUPS).flat())];

  const app = await NestFactory.createApplicationContext(WorkerModule.forQueues(queues));
  // Close workers on SIGINT/SIGTERM so jobs in progress finish instead of stalling.
  app.enableShutdownHooks();

  if (queues.length === 0) {
    // Without a BullMQ worker nothing keeps the event loop open. Stay alive so PM2
    // doesn't restart the process in a loop.
    const idle = setInterval(() => undefined, 60 * 60 * 1000);
    process.once('SIGINT', () => clearInterval(idle));
    process.once('SIGTERM', () => clearInterval(idle));
    logger.warn(`Group "${group}" has no queues yet: idling`);
    return;
  }
  logger.log(`Worker started (group: ${group ?? 'all'}), queues: ${queues.map((q) => q.name).join(', ')}`);
}

void bootstrap();
