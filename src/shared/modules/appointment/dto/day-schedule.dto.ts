import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsISO8601, IsOptional, IsUUID, Matches } from 'class-validator';

export class DayScheduleDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  dealershipId: string;

  @ApiProperty({ example: '2030-01-07', description: 'Calendar day in the tenant timezone' })
  @IsISO8601({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'When given, each technician is flagged as qualified for it or not',
  })
  @IsOptional()
  @IsUUID()
  serviceTypeId?: string;
}
