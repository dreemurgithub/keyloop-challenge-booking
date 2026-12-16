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
  @Column({ type: 'varchar', length: 36 })
  dealershipId: string;

  @ManyToOne(() => Dealership)
  @JoinColumn({ name: 'dealershipId' })
  dealership?: Dealership;

  @Column({ type: 'varchar', length: 36 })
  customerId: string;

  @ManyToOne(() => Customer)
  @JoinColumn({ name: 'customerId' })
  customer?: Customer;

  @Column({ type: 'varchar', length: 36 })
  vehicleId: string;

  @ManyToOne(() => Vehicle)
  @JoinColumn({ name: 'vehicleId' })
  vehicle?: Vehicle;

  @Column({ type: 'varchar', length: 36 })
  serviceTypeId: string;

  @ManyToOne(() => ServiceType)
  @JoinColumn({ name: 'serviceTypeId' })
  serviceType?: ServiceType;

  @Column({ type: 'varchar', length: 36 })
  technicianId: string;

  @ManyToOne(() => Technician)
  @JoinColumn({ name: 'technicianId' })
  technician?: Technician;

  @Column({ type: 'varchar', length: 36 })
  serviceBayId: string;

  @ManyToOne(() => ServiceBay)
  @JoinColumn({ name: 'serviceBayId' })
  serviceBay?: ServiceBay;

  @Column({ type: 'datetime' })
  startTime: Date;

  @Column({ type: 'datetime' })
  endTime: Date;

  @Column({ type: 'varchar', length: 20, default: AppointmentStatus.CONFIRMED })
  status: AppointmentStatus;

  @Column({ type: 'varchar', length: 1000, nullable: true })
  notes: string | null;
}
