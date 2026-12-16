import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { WorkerModule } from './worker.module';

/** Worker process entry point, separate from the API (src/main.ts). */
async function bootstrap() {
  const app = await NestFactory.createApplicationContext(WorkerModule);
  // Close workers on SIGINT/SIGTERM so jobs in progress finish instead of stalling.
  app.enableShutdownHooks();
  new Logger('Worker').log('Worker started, waiting for jobs');
}

void bootstrap();
