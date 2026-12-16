import { BadRequestException, ConflictException } from '@nestjs/common';
import { Command, CommandHandler, ICommandHandler, QueryBus } from '@nestjs/cqrs';
import { findInTenantOrFail } from '../../../../database/find-in-tenant';
import { UnitOfWork } from '../../../../database/unit-of-work';
import { TenantContext } from '../../../../tenancy/tenant-context';
import { addMinutes, parseInTimezone } from '../../../../time/time';
import { Customer } from '../../../customer/customer.entity';
import { PaymentStatus } from '../../../payment/payment-status.enum';
import { Payment } from '../../../payment/payment.entity';
import { Dealership } from '../../../dealership/dealership.entity';
import { ServiceType } from '../../../service-type/service-type.entity';
import { Vehicle } from '../../../vehicle/vehicle.entity';
import { AppointmentStatus } from '../../appointment-status.enum';
import { Appointment } from '../../appointment.entity';
import { AppointmentView, toAppointmentView } from '../../appointment.view';
import { FindFreeQualifiedTechniciansQuery } from '../queries/find-free-qualified-technicians.query';
import { FindFreeServiceBaysQuery } from '../queries/find-free-service-bays.query';

export class CreateAppointmentCommand extends Command<AppointmentView> {
  constructor(
    public readonly tenant: TenantContext,
    public readonly customerId: string,
    public readonly vehicleId: string,
    public readonly serviceTypeId: string,
    public readonly dealershipId: string,
    /** ISO-8601; read in the tenant's timezone when it has no offset. */
    public readonly startTime: string,
    public readonly notes: string | null,
  ) {
    super();
  }
}

/**
 * Books a service appointment. Inside one serialized transaction it:
 *  1. validates that every referenced record exists in the tenant,
 *  2. finds a free service bay and a free, qualified technician for the whole
 *     service duration,
 *  3. persists the appointment holding both, as PENDING_PAYMENT, with a `pending` payment.
 *     A successful payment confirms it (see the payment routes).
 */
@CommandHandler(CreateAppointmentCommand)
export class CreateAppointmentHandler implements ICommandHandler<CreateAppointmentCommand> {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly queryBus: QueryBus,
  ) {}

  async execute(command: CreateAppointmentCommand): Promise<AppointmentView> {
    const { tenant, customerId, vehicleId, serviceTypeId, dealershipId, notes } = command;
    const tenantId = tenant.id;

    const start = parseInTimezone(command.startTime, tenant.timezone);
    if (start.getTime() <= Date.now()) {
      throw new BadRequestException('Appointment start time must be in the future');
    }

    const appointment = await this.unitOfWork.run(async (manager) => {
      await findInTenantOrFail(manager, Dealership, tenantId, dealershipId, 'Dealership');
      await findInTenantOrFail(manager, Customer, tenantId, customerId, 'Customer');
      const vehicle = await findInTenantOrFail(manager, Vehicle, tenantId, vehicleId, 'Vehicle');
      if (vehicle.customerId !== customerId) {
        throw new BadRequestException(`Vehicle ${vehicleId} does not belong to customer ${customerId}`);
      }
      const serviceType = await findInTenantOrFail(
        manager,
        ServiceType,
        tenantId,
        serviceTypeId,
        'Service type',
      );

      const end = addMinutes(start, serviceType.durationMinutes);
      const window = { tenantId, dealershipId, start, end };

      const [bay] = await this.queryBus.execute(
        new FindFreeServiceBaysQuery(window, manager),
      );
      if (!bay) {
        throw new ConflictException('No service bay is available for the requested time');
      }
      const [technician] = await this.queryBus.execute(
        new FindFreeQualifiedTechniciansQuery(window, serviceTypeId, manager),
      );
      if (!technician) {
        throw new ConflictException(
          'No qualified technician is available for the requested time',
        );
      }

      const appointment = await manager.save(
        manager.create(Appointment, {
          tenantId,
          dealershipId,
          customerId,
          vehicleId,
          serviceTypeId,
          technicianId: technician.id,
          serviceBayId: bay.id,
          startTime: start,
          endTime: end,
          status: AppointmentStatus.PENDING_PAYMENT,
          notes,
        }),
      );
      await manager.save(
        manager.create(Payment, {
          tenantId,
          appointmentId: appointment.id,
          status: PaymentStatus.PENDING,
          requestTime: 1,
        }),
      );
      return appointment;
    });

    return toAppointmentView(appointment, tenant.timezone);
  }
}
