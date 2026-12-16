import { IsISO8601, IsOptional, IsUUID } from 'class-validator';

export class ListAppointmentsDto {
  @IsOptional()
  @IsUUID()
  dealershipId?: string;

  /** Only appointments ending after this time. */
  @IsOptional()
  @IsISO8601({ strict: true })
  from?: string;

  /** Only appointments starting before this time. */
  @IsOptional()
  @IsISO8601({ strict: true })
  to?: string;
}
