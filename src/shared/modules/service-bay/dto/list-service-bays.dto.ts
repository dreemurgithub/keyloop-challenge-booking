import { IsOptional, IsUUID } from 'class-validator';

export class ListServiceBaysDto {
  @IsOptional()
  @IsUUID()
  dealershipId?: string;
}
