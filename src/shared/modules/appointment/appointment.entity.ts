import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { TenantScopedEntity } from '../../database/tenant-scoped.entity';
import { Customer } from '../customer/customer.entity';
import { Dealership } from '../dealership/dealership.entity';
import { ServiceBay } from '../service-bay/service-bay.entity';
import { ServiceType } from '../service-type/service-type.entity';
import { Technician } from '../technician/technician.entity';
import { Vehicle } from '../vehicle/vehicle.entity';
import { AppointmentStatus } from './appointment-status.enum';

/**
 * A confirmed booking. Holds one service bay and one technician for
 * [startTime, endTime). Times are stored in UTC.
 */
@Entity('appointments')
@Index(['tenantId', 'serviceBayId', 'startTime'])
@Index(['tenantId', 'technicianId', 'startTime'])
@Index(['tenantId', 'dealershipId', 'startTime'])
export class Appointment extends TenantScopedEntity {
  @ApiProperty({ format: 'uuid' })
  @Column({ type: 'varchar', length: 36 })
  dealershipId: string;

  @ApiPropertyOptional({ type: () => Dealership })
  @ManyToOne(() => Dealership)
  @JoinColumn({ name: 'dealershipId' })
  dealership?: Dealership;

  @ApiProperty({ format: 'uuid' })
  @Column({ type: 'varchar', length: 36 })
  customerId: string;

  @ApiPropertyOptional({ type: () => Customer })
  @ManyToOne(() => Customer)
  @JoinColumn({ name: 'customerId' })
  customer?: Customer;

  @ApiProperty({ format: 'uuid' })
  @Column({ type: 'varchar', length: 36 })
  vehicleId: string;

  @ApiPropertyOptional({ type: () => Vehicle })
  @ManyToOne(() => Vehicle)
  @JoinColumn({ name: 'vehicleId' })
  vehicle?: Vehicle;

  @ApiProperty({ format: 'uuid' })
  @Column({ type: 'varchar', length: 36 })
  serviceTypeId: string;

  @ApiPropertyOptional({ type: () => ServiceType })
  @ManyToOne(() => ServiceType)
  @JoinColumn({ name: 'serviceTypeId' })
  serviceType?: ServiceType;

  @ApiProperty({ format: 'uuid' })
  @Column({ type: 'varchar', length: 36 })
  technicianId: string;

  @ApiPropertyOptional({ type: () => Technician })
  @ManyToOne(() => Technician)
  @JoinColumn({ name: 'technicianId' })
  technician?: Technician;

  @ApiProperty({ format: 'uuid' })
  @Column({ type: 'varchar', length: 36 })
  serviceBayId: string;

  @ApiPropertyOptional({ type: () => ServiceBay })
  @ManyToOne(() => ServiceBay)
  @JoinColumn({ name: 'serviceBayId' })
  serviceBay?: ServiceBay;

  @ApiProperty({ example: '2030-01-07T09:00:00.000Z', description: 'UTC' })
  @Column({ type: 'datetime' })
  startTime: Date;

  @ApiProperty({ example: '2030-01-07T10:00:00.000Z', description: 'UTC' })
  @Column({ type: 'datetime' })
  endTime: Date;

  @ApiProperty({ enum: AppointmentStatus })
  @Column({ type: 'varchar', length: 20, default: AppointmentStatus.CONFIRMED })
  status: AppointmentStatus;

  @ApiProperty({ type: String, nullable: true, example: 'Customer waits on site' })
  @Column({ type: 'varchar', length: 1000, nullable: true })
  notes: string | null;
}
