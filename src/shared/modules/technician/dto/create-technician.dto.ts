import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsNotEmpty,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateTechnicianDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  dealershipId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name: string;

  /** Service types this technician is qualified to perform. */
  @ApiProperty({ type: [String], format: 'uuid', description: 'Service types the technician is qualified to perform' })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  serviceTypeIds: string[];
}
