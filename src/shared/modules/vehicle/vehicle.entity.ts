import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { TenantScopedEntity } from '../../database/tenant-scoped.entity';
import { Customer } from '../customer/customer.entity';

@Entity('vehicles')
@Index(['tenantId', 'customerId'])
export class Vehicle extends TenantScopedEntity {
  @Column({ type: 'varchar', length: 36 })
  customerId: string;

  @ManyToOne(() => Customer)
  @JoinColumn({ name: 'customerId' })
  customer?: Customer;

  @Column({ type: 'varchar', length: 17 })
  vin: string;

  @Column({ type: 'varchar', length: 100 })
  make: string;

  @Column({ type: 'varchar', length: 100 })
  model: string;

  @Column({ type: 'integer' })
  year: number;
}
