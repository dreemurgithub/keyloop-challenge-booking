import { Column, Entity } from 'typeorm';
import { TenantScopedEntity } from '../../database/tenant-scoped.entity';

@Entity('dealerships')
export class Dealership extends TenantScopedEntity {
  @Column({ type: 'varchar', length: 200 })
  name: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  address: string | null;
}
