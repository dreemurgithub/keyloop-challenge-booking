import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { findInTenantOrFail } from '../../shared/database/find-in-tenant';
import { PaymentEvent } from '../../shared/kafka/payment.topic';
import { AppointmentStatus } from '../../shared/modules/appointment/appointment-status.enum';
import { Appointment } from '../../shared/modules/appointment/appointment.entity';
import { PaymentStatus } from '../../shared/modules/payment/payment-status.enum';

/** What a payment status does to an appointment that is waiting for its payment. */
const STATUS_AFTER_PAYMENT: Partial<Record<PaymentStatus, AppointmentStatus>> = {
  [PaymentStatus.SUCCESS]: AppointmentStatus.CONFIRMED,
  [PaymentStatus.REJECT]: AppointmentStatus.CANCELLED,
};

/** Database operations used by appointment jobs. Every read is scoped to the job's tenant. */
@Injectable()
export class AppointmentService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  findById(tenantId: string, appointmentId: string): Promise<Appointment> {
    return findInTenantOrFail(
      this.dataSource.manager,
      Appointment,
      tenantId,
      appointmentId,
      'Appointment',
    );
  }

  /**
   * success confirms the appointment, reject cancels it. Only an appointment still waiting for
   * payment changes, so a repeated or late event does nothing. Returns the new status, or null.
   */
  async applyPayment({ tenantId, appointmentId, status }: PaymentEvent): Promise<AppointmentStatus | null> {
    const next = STATUS_AFTER_PAYMENT[status];
    if (!next) return null;
    const { affected } = await this.dataSource.manager.update(
      Appointment,
      { id: appointmentId, tenantId, status: AppointmentStatus.PENDING_PAYMENT },
      { status: next },
    );
    return affected ? next : null;
  }
}
