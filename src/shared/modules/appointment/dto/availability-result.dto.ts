import { ApiProperty } from '@nestjs/swagger';

export class ResourceRef {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Bay 1' })
  name: string;
}

export class AvailabilityResult {
  @ApiProperty({ description: 'True when at least one bay and one qualified technician are free' })
  available: boolean;

  @ApiProperty({ format: 'uuid' })
  dealershipId: string;

  @ApiProperty({ format: 'uuid' })
  serviceTypeId: string;

  @ApiProperty({ example: 60 })
  durationMinutes: number;

  @ApiProperty({ example: 'Europe/London' })
  timezone: string;

  @ApiProperty({ description: 'UTC' })
  startTime: Date;

  @ApiProperty({ description: 'UTC' })
  endTime: Date;

  @ApiProperty({ example: '2030-01-07T09:00:00+00:00' })
  startTimeLocal: string;

  @ApiProperty({ example: '2030-01-07T10:00:00+00:00' })
  endTimeLocal: string;

  @ApiProperty({ type: [ResourceRef], description: 'Free service bays' })
  serviceBays: ResourceRef[];

  @ApiProperty({ type: [ResourceRef], description: 'Free technicians qualified for the service type' })
  technicians: ResourceRef[];
}
