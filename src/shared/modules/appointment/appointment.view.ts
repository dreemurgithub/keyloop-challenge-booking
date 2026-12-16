import { toLocalIso } from '../../time/time';
import { Appointment } from './appointment.entity';

export type AppointmentView = Appointment & {
  timezone: string;
  startTimeLocal: string;
  endTimeLocal: string;
};

/** Adds the start/end time in the tenant's timezone next to the UTC values. */
export function toAppointmentView(appointment: Appointment, timezone: string): AppointmentView {
  return Object.assign(appointment, {
    timezone,
    startTimeLocal: toLocalIso(appointment.startTime, timezone),
    endTimeLocal: toLocalIso(appointment.endTime, timezone),
  });
}
