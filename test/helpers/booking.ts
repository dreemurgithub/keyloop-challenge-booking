import { DateTime } from 'luxon';
import { In } from 'typeorm';
import { ACTIVE_APPOINTMENT_STATUSES } from '../../src/shared/modules/appointment/appointment-status.enum';
import { Appointment } from '../../src/shared/modules/appointment/appointment.entity';
import { AppointmentView } from '../../src/shared/modules/appointment/appointment.view';
import { CreateAppointmentCommand } from '../../src/shared/modules/appointment/cqrs/commands/create-appointment.command';
import { Payment } from '../../src/shared/modules/payment/payment.entity';
import { Vehicle } from '../../src/shared/modules/vehicle/vehicle.entity';
import { TenantContext } from '../../src/shared/tenancy/tenant-context';
import { TestApp } from './app';
import { Capacity, localIso } from './seeded';

/** Books `capacity` at `start` (tenant local time) through CreateAppointmentCommand, as the API does. */
export function book(
  t: TestApp,
  tenant: TenantContext,
  capacity: Capacity,
  vehicle: Vehicle,
  start: DateTime,
): Promise<AppointmentView> {
  return t.commands.execute(
    new CreateAppointmentCommand(
      tenant,
      vehicle.customerId,
      vehicle.id,
      capacity.serviceType.id,
      capacity.dealership.id,
      localIso(start),
      null,
    ),
  );
}

/** The error a promise rejects with, or undefined when it resolves. */
export function rejection(promise: Promise<unknown>): Promise<unknown> {
  return promise.then(
    () => undefined,
    (e: unknown) => e,
  );
}

/**
 * Pairs of active appointments that hold the same bay or the same technician at overlapping times,
 * across every tenant in the database. Back-to-back ([a, b) then [b, c)) is not an overlap.
 */
export async function doubleBookings(t: TestApp): Promise<string[]> {
  const active = await t.dataSource.manager.find(Appointment, {
    where: { status: In([...ACTIVE_APPOINTMENT_STATUSES]) },
    order: { startTime: 'ASC' },
  });
  const clashes: string[] = [];
  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i];
      const b = active[j];
      if (b.startTime >= a.endTime) continue;
      if (a.tenantId !== b.tenantId) continue;
      if (a.serviceBayId === b.serviceBayId) clashes.push(`bay ${a.serviceBayId}: ${a.id} / ${b.id}`);
      if (a.technicianId === b.technicianId) clashes.push(`technician ${a.technicianId}: ${a.id} / ${b.id}`);
    }
  }
  return clashes;
}

/** The appointment's status and its payment's status, read from the database. */
export async function statuses(t: TestApp, tenantId: string, appointmentId: string) {
  const m = t.dataSource.manager;
  const [appointment, payment] = await Promise.all([
    m.findOneByOrFail(Appointment, { tenantId, id: appointmentId }),
    m.findOneByOrFail(Payment, { tenantId, appointmentId }),
  ]);
  return { appointment: appointment.status, payment: payment.status };
}

/** Hard deletes appointments and their payments (DELETE, not the soft delete of deletedAt). */
export async function deleteAppointments(t: TestApp, tenantId: string, ids: string[]): Promise<void> {
  if (!ids.length) return;
  await t.dataSource.transaction(async (m) => {
    await m.delete(Payment, { tenantId, appointmentId: In(ids) });
    await m.delete(Appointment, { tenantId, id: In(ids) });
  });
}
