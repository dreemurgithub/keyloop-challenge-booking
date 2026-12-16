import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsISO8601, IsOptional, IsUUID } from 'class-validator';

export class ListAppointmentsDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  dealershipId?: string;

  /** Only appointments ending after this time. */
  @ApiPropertyOptional({ example: '2030-01-01T00:00', description: 'Only appointments ending after this time' })
  @IsOptional()
  @IsISO8601({ strict: true })
  from?: string;

  /** Only appointments starting before this time. */
  @ApiPropertyOptional({ example: '2030-02-01T00:00', description: 'Only appointments starting before this time' })
  @IsOptional()
  @IsISO8601({ strict: true })
  to?: string;
}
