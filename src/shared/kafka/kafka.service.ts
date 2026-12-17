import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Consumer, Kafka, logLevel, Partitioners, Producer } from 'kafkajs';
import { KAFKA_BROKERS, KAFKA_CLIENT_ID } from '../queue/queue.config';

/** One Kafka client per process: a lazily connected producer, consumers on demand, topic setup. */
@Injectable()
export class KafkaService implements OnModuleDestroy {
  private readonly logger = new Logger(KafkaService.name);
  private readonly kafka = new Kafka({
    clientId: KAFKA_CLIENT_ID,
    brokers: KAFKA_BROKERS,
    logLevel: logLevel.WARN,
    // Waits ~1 min for the broker (e.g. Kafka still starting next to the workers) before giving up.
    retry: { retries: 10, initialRetryTime: 500, maxRetryTime: 10_000 },
  });
  private producer?: Promise<Producer>;
  private readonly consumers: Consumer[] = [];
  private readonly topics = new Set<string>();

  /** Creates the topic if it doesn't exist yet. Safe to call from every process. */
  async ensureTopic(topic: string): Promise<void> {
    if (this.topics.has(topic)) return;
    const admin = this.kafka.admin();
    await admin.connect();
    try {
      const created = await admin.createTopics({ topics: [{ topic }], waitForLeaders: true });
      if (created) this.logger.log(`Created topic ${topic}`);
      this.topics.add(topic);
    } finally {
      await admin.disconnect();
    }
  }

  /** Sends one JSON message. `key` keeps the messages of one entity in order on one partition. */
  async send(topic: string, key: string, value: object): Promise<void> {
    await this.ensureTopic(topic);
    const producer = await this.getProducer();
    await producer.send({ topic, messages: [{ key, value: JSON.stringify(value) }] });
  }

  /** A consumer in `groupId`; it is disconnected when the module shuts down. */
  consumer(groupId: string): Consumer {
    const consumer = this.kafka.consumer({ groupId });
    this.consumers.push(consumer);
    return consumer;
  }

  private getProducer(): Promise<Producer> {
    this.producer ??= (async () => {
      const producer = this.kafka.producer({ createPartitioner: Partitioners.DefaultPartitioner });
      await producer.connect();
      return producer;
    })().catch((e) => {
      this.producer = undefined; // retry the connection on the next send
      throw e;
    });
    return this.producer;
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.allSettled(this.consumers.map((c) => c.disconnect()));
    if (this.producer) await (await this.producer.catch(() => undefined))?.disconnect();
  }
}
