import { ConflictException } from '@nestjs/common';
import { AppointmentStatus } from '../src/shared/modules/appointment/appointment-status.enum';
import { CancelAppointmentCommand } from '../src/shared/modules/appointment/cqrs/commands/cancel-appointment.command';
import { PaymentStatus } from '../src/shared/modules/payment/payment-status.enum';
import { Payment } from '../src/shared/modules/payment/payment.entity';
import { Vehicle } from '../src/shared/modules/vehicle/vehicle.entity';
import { TenantContext } from '../src/shared/tenancy/tenant-context';
import { bootApp, TestApp } from './helpers/app';
import { book, doubleBookings, rejection } from './helpers/booking';
import { capacities, Capacity, freeSlot, seededTenant, vehicles } from './helpers/seeded';

/**
 * CreateAppointmentCommand on the seeded "London Auto Group": a booking takes a free bay and a free
 * qualified technician for [start, start + duration), and never one already held at that time.
 * Every test books on its own empty day far ahead, so the seeded appointments don't get in the way.
 */
describe('booking a time slot', () => {
  let t: TestApp;
  let tenant: TenantContext;
  let all: Capacity[];
  let cars: Vehicle[];
  /** A vehicle per booking, round robin. */
  const car = (i: number) => cars[i % cars.length];

  /** Enough bays and technicians for 2 bookings, with fewer (or as many) bays than technicians. */
  const bayLimited = () => {
    const found = all.find((c) => c.bayIds.length >= 2 && c.bayIds.length <= c.qualifiedTechnicianIds.length);
    if (!found) throw new Error('The seed has no dealership with fewer bays than qualified technicians');
    return found;
  };

  beforeAll(async () => {
    t = await bootApp();
    tenant = await seededTenant(t.dataSource, 'London Auto Group');
    all = await capacities(t.dataSource, tenant.id);
    cars = await vehicles(t.dataSource, tenant.id);
  });

  afterAll(() => t?.close());

  it('gives each booking of one slot its own bay and qualified technician, then answers 409', async () => {
    const capacity = bayLimited();
    const start = await freeSlot(t, tenant, capacity);
    const end = start.plus({ minutes: capacity.serviceType.durationMinutes });

    const booked = [];
    for (let i = 0; i < capacity.bayIds.length; i++) {
      booked.push(await book(t, tenant, capacity, car(i), start));
    }

    for (const a of booked) {
      expect(a.status).toBe(AppointmentStatus.PENDING_PAYMENT);
      expect(new Date(a.startTime).getTime()).toBe(start.toMillis());
      expect(new Date(a.endTime).getTime()).toBe(end.toMillis());
      expect(capacity.bayIds).toContain(a.serviceBayId);
      expect(capacity.qualifiedTechnicianIds).toContain(a.technicianId);
      const payment = await t.dataSource.manager.findOneBy(Payment, { tenantId: tenant.id, appointmentId: a.id });
      expect(payment?.status).toBe(PaymentStatus.PENDING);
    }
    expect(new Set(booked.map((a) => a.serviceBayId)).size).toBe(booked.length);
    expect(new Set(booked.map((a) => a.technicianId)).size).toBe(booked.length);

    // Every bay is held: the same slot, and one that starts half way through it, are refused.
    for (const at of [start, start.plus({ minutes: capacity.serviceType.durationMinutes / 2 })]) {
      const error = await rejection(book(t, tenant, capacity, car(booked.length), at));
      expect(error).toBeInstanceOf(ConflictException);
      expect((error as ConflictException).message).toMatch(/No service bay/);
    }
  });

  it('refuses a booking when the qualified technicians are busy, even with a bay free', async () => {
    const capacity = all.find((c) => c.qualifiedTechnicianIds.length < c.bayIds.length);
    if (!capacity) throw new Error('The seed has no dealership with fewer qualified technicians than bays');
    const start = await freeSlot(t, tenant, capacity);

    const booked = [];
    for (let i = 0; i < capacity.qualifiedTechnicianIds.length; i++) {
      booked.push(await book(t, tenant, capacity, car(i), start));
    }
    expect(booked.map((a) => a.technicianId).sort()).toEqual([...capacity.qualifiedTechnicianIds].sort());
    expect(new Set(booked.map((a) => a.serviceBayId)).size).toBe(booked.length);

    const error = await rejection(book(t, tenant, capacity, car(booked.length), start));
    expect(error).toBeInstanceOf(ConflictException);
    expect((error as ConflictException).message).toMatch(/No qualified technician/);
  });

  it('allows a booking that starts when the previous one ends', async () => {
    const capacity = bayLimited();
    const start = await freeSlot(t, tenant, capacity, 2);
    const next = start.plus({ minutes: capacity.serviceType.durationMinutes });

    for (let i = 0; i < capacity.bayIds.length; i++) await book(t, tenant, capacity, car(i), start);

    const after = await book(t, tenant, capacity, car(0), next);
    expect(new Date(after.startTime).getTime()).toBe(next.toMillis());
    expect(capacity.bayIds).toContain(after.serviceBayId);
  });

  it('frees the bay and technician of a cancelled appointment', async () => {
    const capacity = bayLimited();
    const start = await freeSlot(t, tenant, capacity);
    const booked = [];
    for (let i = 0; i < capacity.bayIds.length; i++) {
      booked.push(await book(t, tenant, capacity, car(i), start));
    }
    expect(await rejection(book(t, tenant, capacity, car(0), start))).toBeInstanceOf(ConflictException);

    const cancelled = await t.commands.execute(new CancelAppointmentCommand(tenant, booked[0].id));
    expect(cancelled.status).toBe(AppointmentStatus.CANCELLED);

    const rebooked = await book(t, tenant, capacity, car(0), start);
    expect(rebooked.serviceBayId).toBe(booked[0].serviceBayId);
    expect(capacity.qualifiedTechnicianIds).toContain(rebooked.technicianId);
  });

  it('never holds one bay or technician twice at the same time (seeded data and the bookings above)', async () => {
    expect(await doubleBookings(t)).toEqual([]);
  });
});
