import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, LessThan, MoreThan, Repository } from 'typeorm';
import { Page, toPage } from '../../../../pagination/paginated';
import { PageRequest, toSkipTake } from '../../../../pagination/pagination.dto';
import { TenantContext } from '../../../../tenancy/tenant-context';
import { parseInTimezone } from '../../../../time/time';
import { Appointment } from '../../appointment.entity';
import { AppointmentView, toAppointmentView } from '../../appointment.view';

export class ListAppointmentsQuery extends Query<Page<AppointmentView>> {
  constructor(
    public readonly tenant: TenantContext,
    public readonly pageRequest: PageRequest,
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

  async execute({ tenant, pageRequest, dealershipId, from, to }: ListAppointmentsQuery) {
    const where: FindOptionsWhere<Appointment> = {
      tenantId: tenant.id,
      ...(dealershipId && { dealershipId }),
    };
    if (from) where.endTime = MoreThan(parseInTimezone(from, tenant.timezone));
    if (to) where.startTime = LessThan(parseInTimezone(to, tenant.timezone));

    // Related records are included so a page can be shown without loading every lookup list.
    const [rows, total] = await this.appointments.findAndCount({
      where,
      relations: {
        dealership: true,
        customer: true,
        vehicle: true,
        serviceType: true,
        technician: true,
        serviceBay: true,
      },
      order: { startTime: 'ASC', id: 'ASC' },
      ...toSkipTake(pageRequest),
    });
    return toPage(
      [rows.map((row) => toAppointmentView(row, tenant.timezone)), total],
      pageRequest,
    );
  }
}
