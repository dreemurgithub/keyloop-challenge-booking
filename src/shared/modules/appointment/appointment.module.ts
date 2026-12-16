import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppointmentProducerModule } from '../../../worker/appointment/appointment-producer.module';
import { AppointmentController } from './appointment.controller';
import { Appointment } from './appointment.entity';
import { CancelAppointmentHandler } from './cqrs/commands/cancel-appointment.command';
import { CreateAppointmentHandler } from './cqrs/commands/create-appointment.command';
import { CheckAvailabilityHandler } from './cqrs/queries/check-availability.query';
import { FindFreeQualifiedTechniciansHandler } from './cqrs/queries/find-free-qualified-technicians.query';
import { FindFreeServiceBaysHandler } from './cqrs/queries/find-free-service-bays.query';
import { GetDayScheduleHandler } from './cqrs/queries/get-day-schedule.query';
import { GetAppointmentHandler } from './cqrs/queries/get-appointment.query';
import { ListAppointmentsHandler } from './cqrs/queries/list-appointments.query';

@Module({
  imports: [TypeOrmModule.forFeature([Appointment]), AppointmentProducerModule],
  controllers: [AppointmentController],
  providers: [
    CreateAppointmentHandler,
    CancelAppointmentHandler,
    CheckAvailabilityHandler,
    GetAppointmentHandler,
    GetDayScheduleHandler,
    ListAppointmentsHandler,
    FindFreeServiceBaysHandler,
    FindFreeQualifiedTechniciansHandler,
  ],
})
export class AppointmentModule {}
