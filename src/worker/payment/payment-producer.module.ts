import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { PAYMENT_QUEUE } from './payment.queue';
import { PaymentProducer } from './payment.producer';

/** Imported by the API to add jobs to the payment queue. Runs no worker. */
@Module({
  imports: [BullModule.registerQueue({ name: PAYMENT_QUEUE })],
  providers: [PaymentProducer],
  exports: [PaymentProducer],
})
export class PaymentProducerModule {}
