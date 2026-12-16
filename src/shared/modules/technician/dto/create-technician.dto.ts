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
  @IsUUID()
  dealershipId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name: string;

  /** Service types this technician is qualified to perform. */
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  serviceTypeIds: string[];
}
