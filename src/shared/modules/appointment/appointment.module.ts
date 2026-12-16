import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppointmentController } from './appointment.controller';
import { Appointment } from './appointment.entity';
import { AvailabilityService } from './availability.service';
import { CancelAppointmentHandler } from './cqrs/commands/cancel-appointment.command';
import { CreateAppointmentHandler } from './cqrs/commands/create-appointment.command';
import { CheckAvailabilityHandler } from './cqrs/queries/check-availability.query';
import { GetAppointmentHandler } from './cqrs/queries/get-appointment.query';
import { ListAppointmentsHandler } from './cqrs/queries/list-appointments.query';

@Module({
  imports: [TypeOrmModule.forFeature([Appointment])],
  controllers: [AppointmentController],
  providers: [
    AvailabilityService,
    CreateAppointmentHandler,
    CancelAppointmentHandler,
    CheckAvailabilityHandler,
    GetAppointmentHandler,
    ListAppointmentsHandler,
  ],
})
export class AppointmentModule {}
