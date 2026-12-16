import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsISO8601, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateAppointmentDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  customerId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  vehicleId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  serviceTypeId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  dealershipId: string;

  /**
   * Desired start. ISO-8601; with an offset (e.g. "2027-01-05T09:00:00Z") it is
   * taken as-is, without one ("2027-01-05T09:00") it is the tenant's local time.
   */
  @ApiProperty({ example: '2030-01-07T09:00', description: 'ISO-8601. With an offset it is used as-is; without one it is local time in the tenant timezone' })
  @IsISO8601({ strict: true })
  startTime: string;

  @ApiPropertyOptional({ example: 'Customer waits on site' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
