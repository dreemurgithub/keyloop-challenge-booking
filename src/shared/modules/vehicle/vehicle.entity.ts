import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { TenantScopedEntity } from '../../database/tenant-scoped.entity';
import { Customer } from '../customer/customer.entity';

@Entity('vehicles')
@Index(['tenantId', 'customerId'])
export class Vehicle extends TenantScopedEntity {
  @ApiProperty({ format: 'uuid' })
  @Column({ type: 'varchar', length: 36 })
  customerId: string;

  @ApiPropertyOptional({ type: () => Customer })
  @ManyToOne(() => Customer)
  @JoinColumn({ name: 'customerId' })
  customer?: Customer;

  @ApiProperty({ example: '1HGCM82633A004352' })
  @Column({ type: 'varchar', length: 17 })
  vin: string;

  @ApiProperty({ example: 'Honda' })
  @Column({ type: 'varchar', length: 100 })
  make: string;

  @ApiProperty({ example: 'Accord' })
  @Column({ type: 'varchar', length: 100 })
  model: string;

  @ApiProperty({ example: 2020 })
  @Column({ type: 'integer' })
  year: number;
}
