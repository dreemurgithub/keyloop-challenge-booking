import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, Index } from 'typeorm';
import { TenantScopedEntity } from '../../database/tenant-scoped.entity';
import { PaymentStatus } from './payment-status.enum';

/**
 * The payment of one appointment. Created as `pending` with the appointment, then changed by the
 * payment worker (pay / wait / reject jobs), which publishes every change on the Kafka "Payment" topic.
 */
@Entity('payments')
@Index(['tenantId', 'appointmentId'], { unique: true })
export class Payment extends TenantScopedEntity {
  @ApiProperty({ format: 'uuid' })
  @Column({ type: 'varchar', length: 36 })
  appointmentId: string;

  @ApiProperty({ enum: PaymentStatus })
  @Column({ type: 'varchar', length: 20, default: PaymentStatus.PENDING })
  status: PaymentStatus;

  @ApiProperty({
    enum: [1, 2, 3],
    description: 'Starts at 1, +1 for each wait. At 3 the payment is rejected.',
  })
  @Column({ type: 'integer', default: 1 })
  requestTime: number;
}
