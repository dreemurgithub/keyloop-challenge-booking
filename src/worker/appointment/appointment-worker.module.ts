import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { AppointmentProcessor } from './appointment.process';
import { APPOINTMENT_QUEUE } from './appointment.queue';
import { AppointmentService } from './appointment.service';

/** Loaded only by the worker process: consumes the appointment queue. */
@Module({
  imports: [BullModule.registerQueue({ name: APPOINTMENT_QUEUE })],
  providers: [AppointmentService, AppointmentProcessor],
})
export class AppointmentWorkerModule {}
