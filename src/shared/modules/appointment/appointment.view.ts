import { ApiProperty } from '@nestjs/swagger';
import { toLocalIso } from '../../time/time';
import { Appointment } from './appointment.entity';

/** An appointment plus its times in the tenant's timezone. */
export class AppointmentView extends Appointment {
  @ApiProperty({ example: 'Europe/London' })
  timezone: string;

  @ApiProperty({ example: '2030-01-07T09:00:00+00:00' })
  startTimeLocal: string;

  @ApiProperty({ example: '2030-01-07T10:00:00+00:00' })
  endTimeLocal: string;
}

export function toAppointmentView(appointment: Appointment, timezone: string): AppointmentView {
  return Object.assign(appointment, {
    timezone,
    startTimeLocal: toLocalIso(appointment.startTime, timezone),
    endTimeLocal: toLocalIso(appointment.endTime, timezone),
  });
}
