import { IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateServiceBayDto {
  @IsUUID()
  dealershipId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;
}
