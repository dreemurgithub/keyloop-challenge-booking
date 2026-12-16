import { Module } from '@nestjs/common';
import { KafkaService } from './kafka.service';

/** Kafka access for the worker processes. The API doesn't use Kafka. */
@Module({
  providers: [KafkaService],
  exports: [KafkaService],
})
export class KafkaModule {}
