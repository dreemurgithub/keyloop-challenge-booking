import { IsNotEmpty, IsString, IsTimeZone, MaxLength } from 'class-validator';

export class CreateTenantDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  companyName: string;

  @IsTimeZone()
  timezone: string;
}
