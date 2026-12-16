import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { KafkaModule } from '../../shared/kafka/kafka.module';
import { AppointmentProcessor } from './appointment.process';
import { APPOINTMENT_QUEUE } from './appointment.queue';
import { AppointmentService } from './appointment.service';
import { PaymentEventConsumer } from './payment-event.consumer';

/**
 * Loaded only by the worker process: consumes the appointment queue and the Kafka "Payment" topic.
 */
@Module({
  imports: [BullModule.registerQueue({ name: APPOINTMENT_QUEUE }), KafkaModule],
  providers: [AppointmentService, AppointmentProcessor, PaymentEventConsumer],
})
export class AppointmentWorkerModule {}
