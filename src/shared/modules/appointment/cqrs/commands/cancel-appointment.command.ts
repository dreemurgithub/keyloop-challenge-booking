import { ConflictException } from '@nestjs/common';
import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { In } from 'typeorm';
import { findInTenantOrFail } from '../../../../database/find-in-tenant';
import { UnitOfWork } from '../../../../database/unit-of-work';
import { TenantContext } from '../../../../tenancy/tenant-context';
import { OPEN_PAYMENT_STATUSES, PaymentStatus } from '../../../payment/payment-status.enum';
import { Payment } from '../../../payment/payment.entity';
import { ACTIVE_APPOINTMENT_STATUSES, AppointmentStatus } from '../../appointment-status.enum';
import { Appointment } from '../../appointment.entity';
import { AppointmentView, toAppointmentView } from '../../appointment.view';

/** Cancels an appointment, releasing its bay and technician. An unpaid payment is rejected. */
export class CancelAppointmentCommand extends Command<AppointmentView> {
  constructor(
    public readonly tenant: TenantContext,
    public readonly appointmentId: string,
  ) {
    super();
  }
}

@CommandHandler(CancelAppointmentCommand)
export class CancelAppointmentHandler implements ICommandHandler<CancelAppointmentCommand> {
  constructor(private readonly unitOfWork: UnitOfWork) {}

  async execute({ tenant, appointmentId }: CancelAppointmentCommand): Promise<AppointmentView> {
    const appointment = await this.unitOfWork.run(async (manager) => {
      const found = await findInTenantOrFail(
        manager,
        Appointment,
        tenant.id,
        appointmentId,
        'Appointment',
      );
      if (!ACTIVE_APPOINTMENT_STATUSES.includes(found.status)) {
        throw new ConflictException(`Appointment ${appointmentId} is already ${found.status}`);
      }
      found.status = AppointmentStatus.CANCELLED;
      await manager.update(
        Payment,
        { tenantId: tenant.id, appointmentId, status: In([...OPEN_PAYMENT_STATUSES]) },
        { status: PaymentStatus.REJECT },
      );
      return manager.save(found);
    });
    return toAppointmentView(appointment, tenant.timezone);
  }
}
