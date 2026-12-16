import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { APPOINTMENT_QUEUE } from './appointment.queue';
import { AppointmentProducer } from './appointment.producer';

/** Imported by the API to add jobs to the appointment queue. Runs no worker. */
@Module({
  imports: [BullModule.registerQueue({ name: APPOINTMENT_QUEUE })],
  providers: [AppointmentProducer],
  exports: [AppointmentProducer],
})
export class AppointmentProducerModule {}
