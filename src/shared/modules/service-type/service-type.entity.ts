import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity } from 'typeorm';
import { TenantScopedEntity } from '../../database/tenant-scoped.entity';

@Entity('service_types')
export class ServiceType extends TenantScopedEntity {
  @ApiProperty()
  @Column({ type: 'varchar', length: 200 })
  name: string;

  /** How long the bay and technician are both occupied. */
  @ApiProperty({ example: 60, description: 'How long the bay and technician are both occupied' })
  @Column({ type: 'integer' })
  durationMinutes: number;
}
