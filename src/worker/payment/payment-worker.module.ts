import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { KafkaModule } from '../../shared/kafka/kafka.module';
import { PaymentProcessor } from './payment.process';
import { PAYMENT_QUEUE } from './payment.queue';
import { PaymentService } from './payment.service';

/** Loaded only by the worker process: consumes the payment queue and produces to Kafka. */
@Module({
  imports: [BullModule.registerQueue({ name: PAYMENT_QUEUE }), KafkaModule],
  providers: [PaymentService, PaymentProcessor],
})
export class PaymentWorkerModule {}
