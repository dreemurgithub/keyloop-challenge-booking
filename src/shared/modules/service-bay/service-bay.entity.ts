import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { TenantScopedEntity } from '../../database/tenant-scoped.entity';
import { Dealership } from '../dealership/dealership.entity';

@Entity('service_bays')
@Index(['tenantId', 'dealershipId'])
export class ServiceBay extends TenantScopedEntity {
  @ApiProperty({ format: 'uuid' })
  @Column({ type: 'varchar', length: 36 })
  dealershipId: string;

  @ApiPropertyOptional({ type: () => Dealership })
  @ManyToOne(() => Dealership)
  @JoinColumn({ name: 'dealershipId' })
  dealership?: Dealership;

  @ApiProperty()
  @Column({ type: 'varchar', length: 100 })
  name: string;
}
