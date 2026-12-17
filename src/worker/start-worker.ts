import 'reflect-metadata';
import { Logger, Type } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { WorkerGroup } from './worker-group';
import { WorkerModule } from './worker.module';

/** Starts a worker process that consumes the given queue modules. Used by every `main/*.main.ts`. */
export async function startWorker(group: WorkerGroup, queues: Type[]): Promise<void> {
  const logger = new Logger(`Worker:${group}`);
  try {
    await bootstrap(logger, queues);
  } catch (error) {
    // E.g. Kafka or Redis not up yet. Exit so PM2 restarts the process, instead of staying
    // "online" with nothing consuming.
    logger.error(`Failed to start: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}

async function bootstrap(logger: Logger, queues: Type[]): Promise<void> {
  const app = await NestFactory.createApplicationContext(WorkerModule.forQueues(queues));
  // Close workers on SIGINT/SIGTERM so jobs in progress finish instead of stalling.
  app.enableShutdownHooks();

  if (queues.length === 0) {
    // Without a BullMQ worker nothing keeps the event loop open. Stay alive so PM2
    // doesn't restart the process in a loop.
    const idle = setInterval(() => undefined, 60 * 60 * 1000);
    process.once('SIGINT', () => clearInterval(idle));
    process.once('SIGTERM', () => clearInterval(idle));
    logger.warn('No queues yet: idling');
    return;
  }
  logger.log(`Started, queues: ${queues.map((q) => q.name).join(', ')}`);
}
