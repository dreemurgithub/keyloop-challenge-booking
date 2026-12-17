import { Queue } from 'bullmq';
import { Kafka, logLevel } from 'kafkajs';
import { KAFKA_BROKERS, REDIS_HOST, REDIS_PORT } from '../../src/shared/queue/queue.config';
import { APPOINTMENT_QUEUE } from '../../src/worker/appointment/appointment.queue';
import { PAYMENT_QUEUE } from '../../src/worker/payment/payment.queue';
import { kafkaGroupId, WorkerGroup } from '../../src/worker/worker-group';
import { waitFor } from './wait-for';

export const redisConnection = { host: REDIS_HOST, port: REDIS_PORT };

export const kafkaClient = () =>
  new Kafka({ clientId: 'booking-tests', brokers: KAFKA_BROKERS, logLevel: logLevel.NOTHING });

/**
 * The tests start their own workers on the real queues and Kafka group. Another worker would take
 * their jobs and messages and run them against its own database, so fail early when one is still
 * running after the PM2 workers were paused (e.g. `npm run start:worker:dev`).
 */
export async function assertNoOtherWorkers(): Promise<void> {
  const busy: string[] = [];
  for (const name of [PAYMENT_QUEUE, APPOINTMENT_QUEUE]) {
    const queue = new Queue(name, { connection: redisConnection });
    try {
      const count = await queue.getWorkersCount();
      if (count) busy.push(`${count} worker(s) on the BullMQ queue "${name}"`);
    } finally {
      await queue.close();
    }
  }
  const admin = kafkaClient().admin();
  await admin.connect();
  try {
    const group = kafkaGroupId(WorkerGroup.Appointment);
    const members = async () => (await admin.describeGroups([group])).groups[0]?.members.length ?? 0;
    // A process that just stopped or crashed stays a member until its session expires (30 s),
    // so only a member that is still there after that is a running worker.
    const left = await waitFor(async () => (await members()) === 0, {
      timeoutMs: 45_000,
      intervalMs: 1_000,
      what: `the Kafka consumer group "${group}" to be empty`,
    }).catch(() => false);
    if (!left) busy.push(`${await members()} member(s) in the Kafka consumer group "${group}"`);
  } finally {
    await admin.disconnect();
  }
  if (busy.length) {
    throw new Error(
      `Other workers are running: ${busy.join(', ')}. Stop them first (e.g. npm run start:worker:dev).`,
    );
  }
}
