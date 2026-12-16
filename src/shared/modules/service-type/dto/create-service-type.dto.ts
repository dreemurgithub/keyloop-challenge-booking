import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateServiceTypeDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name: string;

  @ApiProperty({ example: 60, description: 'How long the bay and technician are both occupied' })
  @IsInt()
  @Min(5)
  @Max(24 * 60)
  durationMinutes: number;
}
