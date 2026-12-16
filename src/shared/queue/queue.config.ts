/**
 * Redis connection for BullMQ. Defaults match docker-compose.yml, which publishes Redis on
 * localhost:6380 (not 6379) so it doesn't clash with a Redis installed on the host.
 */
export const REDIS_HOST = process.env.REDIS_HOST ?? 'localhost';
export const REDIS_PORT = Number(process.env.REDIS_PORT ?? 6380);

/**
 * Kafka broker. docker-compose.yml publishes it on localhost:9094 (not 9092).
 * Used by the workers: see src/shared/kafka/.
 */
export const KAFKA_BROKERS = (process.env.KAFKA_BROKERS ?? 'localhost:9094').split(',');
export const KAFKA_CLIENT_ID = process.env.KAFKA_CLIENT_ID ?? 'keyloop-booking';
