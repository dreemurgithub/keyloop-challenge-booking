import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../database/base.entity';

/** The tenant is the isolation boundary itself, so its own id is the tenantId. */
@Entity('tenants')
export class Tenant extends BaseEntity {
  @Column({ type: 'varchar', length: 200 })
  companyName: string;

  /** IANA zone, e.g. "Europe/London". Booking times without an offset are read in this zone. */
  @Column({ type: 'varchar', length: 64 })
  timezone: string;
}
