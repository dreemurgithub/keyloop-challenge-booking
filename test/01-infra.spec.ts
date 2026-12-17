import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import IORedis from 'ioredis';
import { ROOT } from './helpers/env';
import { kafkaClient, redisConnection } from './helpers/infra';
import { waitFor } from './helpers/wait-for';

interface ComposeService {
  Service: string;
  State: string;
  Health: string;
}

/** Redis and Kafka must already be up: npm run infra:up. */
describe('infrastructure (Docker)', () => {
  it('runs the redis and kafka containers, healthy', () => {
    const out = execFileSync('docker', ['compose', 'ps', '--format', 'json'], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    // One JSON object per line (older Compose versions print one array).
    const services: ComposeService[] = out
      .split('\n')
      .filter((line) => line.trim())
      .flatMap((line) => [JSON.parse(line)].flat());

    for (const name of ['redis', 'kafka']) {
      expect(services.find((s) => s.Service === name)).toMatchObject({
        Service: name,
        State: 'running',
        Health: 'healthy',
      });
    }
  });

  it('answers PING on Redis', async () => {
    const redis = new IORedis({ ...redisConnection, lazyConnect: true, maxRetriesPerRequest: 1 });
    try {
      await redis.connect();
      await expect(redis.ping()).resolves.toBe('PONG');
    } finally {
      redis.disconnect();
    }
  });

  it('produces and consumes a message on Kafka', async () => {
    const kafka = kafkaClient();
    const topic = 'booking-tests';
    const groupId = `booking-tests-${randomUUID()}`;
    const value = randomUUID();
    const received: string[] = [];

    const admin = kafka.admin();
    const producer = kafka.producer();
    const consumer = kafka.consumer({ groupId });
    await admin.connect();
    try {
      expect((await admin.describeCluster()).brokers.length).toBeGreaterThan(0);
      await admin.createTopics({ topics: [{ topic }], waitForLeaders: true });

      await producer.connect();
      await producer.send({ topic, messages: [{ value }] });

      await consumer.connect();
      await consumer.subscribe({ topic, fromBeginning: true });
      await consumer.run({ eachMessage: async ({ message }) => void received.push(String(message.value)) });
      await waitFor(() => received.includes(value), { timeoutMs: 30_000, what: 'the message' });
    } finally {
      await consumer.disconnect();
      await producer.disconnect();
      await admin.deleteGroups([groupId]).catch(() => undefined);
      await admin.disconnect();
    }
  });
});
