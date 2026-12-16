import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { TenantScopedEntity } from '../../database/tenant-scoped.entity';
import { Dealership } from '../dealership/dealership.entity';
import { TechnicianQualification } from './technician-qualification.entity';

@Entity('technicians')
@Index(['tenantId', 'dealershipId'])
export class Technician extends TenantScopedEntity {
  @ApiProperty({ format: 'uuid' })
  @Column({ type: 'varchar', length: 36 })
  dealershipId: string;

  @ApiPropertyOptional({ type: () => Dealership })
  @ManyToOne(() => Dealership)
  @JoinColumn({ name: 'dealershipId' })
  dealership?: Dealership;

  @ApiProperty()
  @Column({ type: 'varchar', length: 200 })
  name: string;

  @ApiPropertyOptional({ type: () => [TechnicianQualification] })
  @OneToMany(() => TechnicianQualification, (q) => q.technician, { cascade: ['insert'] })
  qualifications?: TechnicianQualification[];
}
