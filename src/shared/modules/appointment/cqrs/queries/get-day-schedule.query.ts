import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, In, LessThan, MoreThan } from 'typeorm';
import { findInTenantOrFail } from '../../../../database/find-in-tenant';
import { TenantContext } from '../../../../tenancy/tenant-context';
import { shortName } from '../../../../text/short-name';
import { localDayBounds, toLocalIso } from '../../../../time/time';
import { Dealership } from '../../../dealership/dealership.entity';
import { ServiceBay } from '../../../service-bay/service-bay.entity';
import { ServiceType } from '../../../service-type/service-type.entity';
import { TechnicianQualification } from '../../../technician/technician-qualification.entity';
import { Technician } from '../../../technician/technician.entity';
import { ACTIVE_APPOINTMENT_STATUSES } from '../../appointment-status.enum';
import { Appointment } from '../../appointment.entity';
import { BusySlot, DayScheduleResult } from '../../dto/day-schedule-result.dto';

/** Every bay and technician of a dealership with the time they are booked on one day. */
export class GetDayScheduleQuery extends Query<DayScheduleResult> {
  constructor(
    public readonly tenant: TenantContext,
    public readonly dealershipId: string,
    /** "YYYY-MM-DD" in the tenant timezone. */
    public readonly date: string,
    public readonly serviceTypeId?: string,
  ) {
    super();
  }
}

@QueryHandler(GetDayScheduleQuery)
export class GetDayScheduleHandler implements IQueryHandler<GetDayScheduleQuery> {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async execute({
    tenant,
    dealershipId,
    date,
    serviceTypeId,
  }: GetDayScheduleQuery): Promise<DayScheduleResult> {
    const manager = this.dataSource.manager;
    const tenantId = tenant.id;

    await findInTenantOrFail(manager, Dealership, tenantId, dealershipId, 'Dealership');
    if (serviceTypeId) {
      await findInTenantOrFail(manager, ServiceType, tenantId, serviceTypeId, 'Service type');
    }

    const { start, end } = localDayBounds(date, tenant.timezone);

    const [bays, technicians, appointments, qualifications] = await Promise.all([
      manager.find(ServiceBay, { where: { tenantId, dealershipId }, order: { name: 'ASC' } }),
      manager.find(Technician, { where: { tenantId, dealershipId }, order: { name: 'ASC' } }),
      manager.find(Appointment, {
        where: {
          tenantId,
          dealershipId,
          status: In([...ACTIVE_APPOINTMENT_STATUSES]),
          startTime: LessThan(end),
          endTime: MoreThan(start),
        },
        order: { startTime: 'ASC' },
      }),
      serviceTypeId
        ? manager.find(TechnicianQualification, { where: { tenantId, serviceTypeId } })
        : Promise.resolve(undefined),
    ]);

    const byBay = new Map<string, BusySlot[]>();
    const byTechnician = new Map<string, BusySlot[]>();
    for (const a of appointments) {
      const slot: BusySlot = {
        appointmentId: a.id,
        startTimeLocal: toLocalIso(a.startTime, tenant.timezone),
        endTimeLocal: toLocalIso(a.endTime, tenant.timezone),
      };
      push(byBay, a.serviceBayId, slot);
      push(byTechnician, a.technicianId, slot);
    }
    const qualified = qualifications && new Set(qualifications.map((q) => q.technicianId));

    return {
      dealershipId,
      date,
      timezone: tenant.timezone,
      dayStartLocal: toLocalIso(start, tenant.timezone),
      dayEndLocal: toLocalIso(end, tenant.timezone),
      serviceBays: bays.map((bay) => ({
        id: bay.id,
        name: bay.name,
        shortName: shortName(bay.name),
        busy: byBay.get(bay.id) ?? [],
      })),
      technicians: technicians.map((tech) => ({
        id: tech.id,
        name: tech.name,
        shortName: shortName(tech.name),
        qualified: qualified ? qualified.has(tech.id) : true,
        busy: byTechnician.get(tech.id) ?? [],
      })),
    };
  }
}

function push<K, V>(map: Map<K, V[]>, key: K, value: V): void {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}
