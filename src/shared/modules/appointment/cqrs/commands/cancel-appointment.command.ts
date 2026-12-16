import { ConflictException } from '@nestjs/common';
import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { findInTenantOrFail } from '../../../../database/find-in-tenant';
import { UnitOfWork } from '../../../../database/unit-of-work';
import { TenantContext } from '../../../../tenancy/tenant-context';
import { AppointmentStatus } from '../../appointment-status.enum';
import { Appointment } from '../../appointment.entity';
import { AppointmentView, toAppointmentView } from '../../appointment.view';

/** Cancels an appointment, releasing its bay and technician. */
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
      if (found.status !== AppointmentStatus.CONFIRMED) {
        throw new ConflictException(`Appointment ${appointmentId} is already ${found.status}`);
      }
      found.status = AppointmentStatus.CANCELLED;
      return manager.save(found);
    });
    return toAppointmentView(appointment, tenant.timezone);
  }
}
