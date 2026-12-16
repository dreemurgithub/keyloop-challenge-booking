import { IsOptional, IsUUID } from 'class-validator';

export class ListTechniciansDto {
  @IsOptional()
  @IsUUID()
  dealershipId?: string;
}
