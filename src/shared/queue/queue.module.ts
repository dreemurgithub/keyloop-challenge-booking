import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { REDIS_HOST, REDIS_PORT } from './queue.config';

/**
 * Shared BullMQ connection. Feature modules register their own queue with
 * `BullModule.registerQueue({ name })` and provide a producer and a processor.
 */
@Global()
@Module({
  imports: [
    BullModule.forRoot({
      connection: { host: REDIS_HOST, port: REDIS_PORT },
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: 1000,
        removeOnFail: 5000,
      },
    }),
  ],
})
export class QueueModule {}
