import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, LessThan, MoreThan, Repository } from 'typeorm';
import { TenantContext } from '../../../../tenancy/tenant-context';
import { parseInTimezone } from '../../../../time/time';
import { Appointment } from '../../appointment.entity';
import { AppointmentView, toAppointmentView } from '../../appointment.view';

export class ListAppointmentsQuery extends Query<AppointmentView[]> {
  constructor(
    public readonly tenant: TenantContext,
    public readonly dealershipId?: string,
    public readonly from?: string,
    public readonly to?: string,
  ) {
    super();
  }
}

@QueryHandler(ListAppointmentsQuery)
export class ListAppointmentsHandler implements IQueryHandler<ListAppointmentsQuery> {
  constructor(
    @InjectRepository(Appointment) private readonly appointments: Repository<Appointment>,
  ) {}

  async execute({ tenant, dealershipId, from, to }: ListAppointmentsQuery) {
    const where: FindOptionsWhere<Appointment> = {
      tenantId: tenant.id,
      ...(dealershipId && { dealershipId }),
    };
    if (from) where.endTime = MoreThan(parseInTimezone(from, tenant.timezone));
    if (to) where.startTime = LessThan(parseInTimezone(to, tenant.timezone));

    const rows = await this.appointments.find({ where, order: { startTime: 'ASC' } });
    return rows.map((row) => toAppointmentView(row, tenant.timezone));
  }
}
