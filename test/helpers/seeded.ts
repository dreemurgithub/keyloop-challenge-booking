import { DateTime } from 'luxon';
import { DataSource } from 'typeorm';
import { CheckAvailabilityQuery } from '../../src/shared/modules/appointment/cqrs/queries/check-availability.query';
import { Dealership } from '../../src/shared/modules/dealership/dealership.entity';
import { ServiceBay } from '../../src/shared/modules/service-bay/service-bay.entity';
import { ServiceType } from '../../src/shared/modules/service-type/service-type.entity';
import { TechnicianQualification } from '../../src/shared/modules/technician/technician-qualification.entity';
import { Technician } from '../../src/shared/modules/technician/technician.entity';
import { Tenant } from '../../src/shared/modules/tenant/tenant.entity';
import { Vehicle } from '../../src/shared/modules/vehicle/vehicle.entity';
import { TenantContext } from '../../src/shared/tenancy/tenant-context';
import { TestApp } from './app';

/** A tenant created by the seed test (02-seed). */
export async function seededTenant(dataSource: DataSource, companyName: string): Promise<TenantContext> {
  const tenant = await dataSource.manager.findOneBy(Tenant, { companyName });
  if (!tenant) {
    throw new Error(`Tenant "${companyName}" not found in ${process.env.DB_PATH}: run test/02-seed.test.ts first`);
  }
  return { id: tenant.id, timezone: tenant.timezone };
}

/** A dealership and service type, with how many bays and qualified technicians they have. */
export interface Capacity {
  dealership: Dealership;
  serviceType: ServiceType;
  bayIds: string[];
  qualifiedTechnicianIds: string[];
}

/** Every (dealership, service type) of the tenant that has at least one qualified technician. */
export async function capacities(dataSource: DataSource, tenantId: string): Promise<Capacity[]> {
  const m = dataSource.manager;
  const [dealerships, serviceTypes, bays, technicians, qualifications] = await Promise.all([
    m.findBy(Dealership, { tenantId }),
    m.findBy(ServiceType, { tenantId }),
    m.findBy(ServiceBay, { tenantId }),
    m.findBy(Technician, { tenantId }),
    m.findBy(TechnicianQualification, { tenantId }),
  ]);
  const result: Capacity[] = [];
  for (const dealership of dealerships) {
    const bayIds = bays.filter((b) => b.dealershipId === dealership.id).map((b) => b.id);
    for (const serviceType of serviceTypes) {
      const qualifiedTechnicianIds = technicians
        .filter((t) => t.dealershipId === dealership.id)
        .filter((t) => qualifications.some((q) => q.technicianId === t.id && q.serviceTypeId === serviceType.id))
        .map((t) => t.id);
      if (bayIds.length && qualifiedTechnicianIds.length) {
        result.push({ dealership, serviceType, bayIds, qualifiedTechnicianIds });
      }
    }
  }
  return result;
}

/** Customers' vehicles of the tenant, to book with. */
export async function vehicles(dataSource: DataSource, tenantId: string): Promise<Vehicle[]> {
  const list = await dataSource.manager.find(Vehicle, { where: { tenantId }, order: { vin: 'ASC' } });
  if (!list.length) throw new Error('The seeded tenant has no vehicles');
  return list;
}

/**
 * A local start time (no offset) at 10:00 on a weekday far ahead, when every bay and every
 * qualified technician of `capacity` is free for `slots` back-to-back services. Starts at a random
 * day so repeated runs on the same DB don't reuse a full day.
 */
export async function freeSlot(
  t: TestApp,
  tenant: TenantContext,
  capacity: Capacity,
  slots = 2,
): Promise<DateTime> {
  let day = DateTime.now()
    .setZone(tenant.timezone)
    .startOf('day')
    .plus({ days: 400 + Math.floor(Math.random() * 2000) });
  for (let tries = 0; tries < 60; tries++, day = day.plus({ days: 1 })) {
    if (day.weekday > 5) continue;
    const start = day.set({ hour: 10 });
    let allFree = true;
    for (let i = 0; i < slots && allFree; i++) {
      const at = start.plus({ minutes: i * capacity.serviceType.durationMinutes });
      const result = await t.queries.execute(
        new CheckAvailabilityQuery(tenant, capacity.dealership.id, capacity.serviceType.id, localIso(at)),
      );
      allFree =
        result.serviceBays.length === capacity.bayIds.length &&
        result.technicians.length === capacity.qualifiedTechnicianIds.length;
    }
    if (allFree) return start;
  }
  throw new Error('No free day found');
}

/** Local ISO time without offset, as the API takes it (read in the tenant's timezone). */
export function localIso(time: DateTime): string {
  return time.toISO({ includeOffset: false, suppressMilliseconds: true })!;
}
