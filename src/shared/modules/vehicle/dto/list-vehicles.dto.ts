import { IsOptional, IsUUID } from 'class-validator';

export class ListVehiclesDto {
  @IsOptional()
  @IsUUID()
  customerId?: string;
}
