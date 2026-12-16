import { IsISO8601, IsUUID } from 'class-validator';

export class CheckAvailabilityDto {
  @IsUUID()
  dealershipId: string;

  @IsUUID()
  serviceTypeId: string;

  /** Same format rules as CreateAppointmentDto.startTime. */
  @IsISO8601({ strict: true })
  startTime: string;
}
