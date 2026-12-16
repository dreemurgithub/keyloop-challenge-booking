import { Type } from '@nestjs/common';
import { AppointmentWorkerModule } from './appointment/appointment-worker.module';

/**
 * Worker groups: which queue modules a worker process of each group loads.
 * PM2 picks the group with WORKER_GROUP and the number of processes with `instances`
 * (ecosystem.config.js). How many jobs one process runs at once is set per queue:
 * see `*_CONCURRENCY` in `<name>.queue.ts`.
 */
export const WORKER_GROUPS = {
  appointment: [AppointmentWorkerModule],
  // Reserved for a queue we haven't defined yet. Its process idles until a queue is added here.
  reserved: [],
} satisfies Record<string, Type[]>;

export type WorkerGroupName = keyof typeof WORKER_GROUPS;
