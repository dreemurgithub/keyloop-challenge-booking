import { ApiProperty } from '@nestjs/swagger';

export class BusySlot {
  @ApiProperty({ format: 'uuid' })
  appointmentId: string;

  @ApiProperty({ example: '2030-01-07T09:00:00+00:00', description: 'Tenant local time' })
  startTimeLocal: string;

  @ApiProperty({ example: '2030-01-07T10:00:00+00:00', description: 'Tenant local time' })
  endTimeLocal: string;
}

export class ScheduledResource {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Bay 1' })
  name: string;

  @ApiProperty({ example: 'B1', description: 'Initials of the name, numbers kept whole' })
  shortName: string;

  @ApiProperty({ type: [BusySlot], description: 'Confirmed and pending-payment appointments overlapping the day' })
  busy: BusySlot[];
}

export class ScheduledTechnician extends ScheduledResource {
  @ApiProperty({ description: 'Qualified for the requested service type (true when none was given)' })
  qualified: boolean;
}

export class DayScheduleResult {
  @ApiProperty({ format: 'uuid' })
  dealershipId: string;

  @ApiProperty({ example: '2030-01-07' })
  date: string;

  @ApiProperty({ example: 'Europe/London' })
  timezone: string;

  @ApiProperty({ example: '2030-01-07T00:00:00+00:00' })
  dayStartLocal: string;

  @ApiProperty({ example: '2030-01-08T00:00:00+00:00' })
  dayEndLocal: string;

  @ApiProperty({ type: [ScheduledResource] })
  serviceBays: ScheduledResource[];

  @ApiProperty({ type: [ScheduledTechnician] })
  technicians: ScheduledTechnician[];
}
