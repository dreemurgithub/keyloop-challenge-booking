import { IsISO8601, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateAppointmentDto {
  @IsUUID()
  customerId: string;

  @IsUUID()
  vehicleId: string;

  @IsUUID()
  serviceTypeId: string;

  @IsUUID()
  dealershipId: string;

  /**
   * Desired start. ISO-8601; with an offset (e.g. "2027-01-05T09:00:00Z") it is
   * taken as-is, without one ("2027-01-05T09:00") it is the tenant's local time.
   */
  @IsISO8601({ strict: true })
  startTime: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
