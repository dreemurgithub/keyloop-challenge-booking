import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { TenantScopedEntity } from '../../database/tenant-scoped.entity';
import { ServiceType } from '../service-type/service-type.entity';
import { Technician } from './technician.entity';

/** A technician is qualified to perform a service type. */
@Entity('technician_qualifications')
@Index(['tenantId', 'serviceTypeId', 'technicianId'])
export class TechnicianQualification extends TenantScopedEntity {
  @ApiProperty({ format: 'uuid' })
  @Column({ type: 'varchar', length: 36 })
  technicianId: string;

  @ApiPropertyOptional({ type: () => Technician })
  @ManyToOne(() => Technician, (t) => t.qualifications)
  @JoinColumn({ name: 'technicianId' })
  technician?: Technician;

  @ApiProperty({ format: 'uuid' })
  @Column({ type: 'varchar', length: 36 })
  serviceTypeId: string;

  @ApiPropertyOptional({ type: () => ServiceType })
  @ManyToOne(() => ServiceType)
  @JoinColumn({ name: 'serviceTypeId' })
  serviceType?: ServiceType;
}
