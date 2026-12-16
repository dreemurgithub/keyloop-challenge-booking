import { ApiProperty } from '@nestjs/swagger';
import { IsISO8601, IsUUID } from 'class-validator';

export class CheckAvailabilityDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  dealershipId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  serviceTypeId: string;

  /** Same format rules as CreateAppointmentDto.startTime. */
  @ApiProperty({ example: '2030-01-07T09:00', description: 'ISO-8601. With an offset it is used as-is; without one it is local time in the tenant timezone' })
  @IsISO8601({ strict: true })
  startTime: string;
}
