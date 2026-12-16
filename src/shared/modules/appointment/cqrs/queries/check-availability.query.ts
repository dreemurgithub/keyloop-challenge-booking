import { IQueryHandler, Query, QueryBus, QueryHandler } from '@nestjs/cqrs';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { findInTenantOrFail } from '../../../../database/find-in-tenant';
import { TenantContext } from '../../../../tenancy/tenant-context';
import { addMinutes, parseInTimezone, toLocalIso } from '../../../../time/time';
import { Dealership } from '../../../dealership/dealership.entity';
import { ServiceType } from '../../../service-type/service-type.entity';
import { AvailabilityResult } from '../../dto/availability-result.dto';
import { FindFreeQualifiedTechniciansQuery } from './find-free-qualified-technicians.query';
import { FindFreeServiceBaysQuery } from './find-free-service-bays.query';

/** Read-only preview of what CreateAppointmentCommand would find. */
export class CheckAvailabilityQuery extends Query<AvailabilityResult> {
  constructor(
    public readonly tenant: TenantContext,
    public readonly dealershipId: string,
    public readonly serviceTypeId: string,
    public readonly startTime: string,
  ) {
    super();
  }
}

@QueryHandler(CheckAvailabilityQuery)
export class CheckAvailabilityHandler implements IQueryHandler<CheckAvailabilityQuery> {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly queryBus: QueryBus,
  ) {}

  async execute(query: CheckAvailabilityQuery): Promise<AvailabilityResult> {
    const { tenant, dealershipId, serviceTypeId } = query;
    const manager = this.dataSource.manager;

    await findInTenantOrFail(manager, Dealership, tenant.id, dealershipId, 'Dealership');
    const serviceType = await findInTenantOrFail(
      manager,
      ServiceType,
      tenant.id,
      serviceTypeId,
      'Service type',
    );

    const start = parseInTimezone(query.startTime, tenant.timezone);
    const end = addMinutes(start, serviceType.durationMinutes);
    const window = { tenantId: tenant.id, dealershipId, start, end };

    const [bays, technicians] = await Promise.all([
      this.queryBus.execute(new FindFreeServiceBaysQuery(window, manager)),
      this.queryBus.execute(new FindFreeQualifiedTechniciansQuery(window, serviceTypeId, manager)),
    ]);

    return {
      available: bays.length > 0 && technicians.length > 0,
      dealershipId,
      serviceTypeId,
      durationMinutes: serviceType.durationMinutes,
      timezone: tenant.timezone,
      startTime: start,
      endTime: end,
      startTimeLocal: toLocalIso(start, tenant.timezone),
      endTimeLocal: toLocalIso(end, tenant.timezone),
      serviceBays: bays.map(({ id, name }) => ({ id, name })),
      technicians: technicians.map(({ id, name }) => ({ id, name })),
    };
  }
}
