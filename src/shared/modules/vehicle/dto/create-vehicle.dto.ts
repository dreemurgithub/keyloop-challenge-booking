import { IsInt, IsNotEmpty, IsString, IsUUID, Length, Max, MaxLength, Min } from 'class-validator';

export class CreateVehicleDto {
  @IsUUID()
  customerId: string;

  @IsString()
  @Length(17, 17)
  vin: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  make: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  model: string;

  @IsInt()
  @Min(1900)
  @Max(2100)
  year: number;
}
