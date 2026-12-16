import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { findInTenantOrFail } from '../../../../database/find-in-tenant';
import { TenantContext } from '../../../../tenancy/tenant-context';
import { Appointment } from '../../appointment.entity';
import { AppointmentView, toAppointmentView } from '../../appointment.view';

export class GetAppointmentQuery extends Query<AppointmentView> {
  constructor(
    public readonly tenant: TenantContext,
    public readonly appointmentId: string,
  ) {
    super();
  }
}

@QueryHandler(GetAppointmentQuery)
export class GetAppointmentHandler implements IQueryHandler<GetAppointmentQuery> {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async execute({ tenant, appointmentId }: GetAppointmentQuery): Promise<AppointmentView> {
    const appointment = await findInTenantOrFail(
      this.dataSource.manager,
      Appointment,
      tenant.id,
      appointmentId,
      'Appointment',
      {
        dealership: true,
        customer: true,
        vehicle: true,
        serviceType: true,
        technician: true,
        serviceBay: true,
      },
    );
    return toAppointmentView(appointment, tenant.timezone);
  }
}
