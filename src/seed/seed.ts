import 'reflect-metadata';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { ConflictException, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { CommandBus } from '@nestjs/cqrs';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DateTime } from 'luxon';
import { DataSource, In } from 'typeorm';
import { AppModule } from '../app.module';
import { AppointmentStatus } from '../shared/modules/appointment/appointment-status.enum';
import { Appointment } from '../shared/modules/appointment/appointment.entity';
import { CancelAppointmentCommand } from '../shared/modules/appointment/cqrs/commands/cancel-appointment.command';
import { CreateAppointmentCommand } from '../shared/modules/appointment/cqrs/commands/create-appointment.command';
import { CreateCustomerCommand } from '../shared/modules/customer/cqrs/commands/create-customer.command';
import { CreateDealershipCommand } from '../shared/modules/dealership/cqrs/commands/create-dealership.command';
import { CreateServiceBayCommand } from '../shared/modules/service-bay/cqrs/commands/create-service-bay.command';
import { CreateServiceTypeCommand } from '../shared/modules/service-type/cqrs/commands/create-service-type.command';
import { CreateTechnicianCommand } from '../shared/modules/technician/cqrs/commands/create-technician.command';
import { CreateTenantCommand } from '../shared/modules/tenant/cqrs/commands/create-tenant.command';
import { PaymentStatus } from '../shared/modules/payment/payment-status.enum';
import { Payment } from '../shared/modules/payment/payment.entity';
import { Tenant } from '../shared/modules/tenant/tenant.entity';
import { CreateVehicleCommand } from '../shared/modules/vehicle/cqrs/commands/create-vehicle.command';
import { DB_PATH } from '../shared/database/data-source';
import { SERVICE_TYPES, TENANTS, TenantSeed } from './seed-data';

/**
 * Applies pending migrations, then seeds demo tenants through the regular command bus, so seeded appointments
 * obey the same availability rules as real bookings.
 *
 *   npm run seed            # adds tenants that don't exist yet (matched by company name)
 *   npm run seed -- --reset # drops all data first
 */

const logger = new Logger('Seed');

/** Deterministic PRNG (mulberry32) so every run produces the same data. */
function rng(seed: number) {
  let a = seed;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (min: number, max: number) => min + Math.floor(next() * (max - min + 1)),
    pick: <T>(items: T[]): T => items[Math.floor(next() * items.length)],
  };
}

/** A syntactically valid 17-char VIN (no I, O or Q). */
function makeVin(random: ReturnType<typeof rng>): string {
  const chars = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789';
  return Array.from({ length: 17 }, () => chars[Math.floor(random.next() * chars.length)]).join('');
}

/** The next `count` weekdays after today in `timezone`, as local dates. */
function nextWorkingDays(timezone: string, count: number): DateTime[] {
  const days: DateTime[] = [];
  let day = DateTime.now().setZone(timezone).startOf('day');
  while (days.length < count) {
    day = day.plus({ days: 1 });
    if (day.weekday <= 5) days.push(day);
  }
  return days;
}

async function seedTenant(bus: CommandBus, dataSource: DataSource, seed: TenantSeed, index: number) {
  const random = rng(1000 + index);
  const tenant = await bus.execute(new CreateTenantCommand(seed.companyName, seed.timezone));
  const ctx = { id: tenant.id, timezone: tenant.timezone };

  const serviceTypes = new Map<string, string>();
  for (const st of SERVICE_TYPES) {
    const created = await bus.execute(new CreateServiceTypeCommand(tenant.id, st.name, st.durationMinutes));
    serviceTypes.set(st.name, created.id);
  }

  const dealershipIds: string[] = [];
  let bayCount = 0;
  let techCount = 0;
  for (const d of seed.dealerships) {
    const dealership = await bus.execute(new CreateDealershipCommand(tenant.id, d.name, d.address));
    dealershipIds.push(dealership.id);
    for (let i = 1; i <= d.bays; i++) {
      await bus.execute(new CreateServiceBayCommand(tenant.id, dealership.id, `Bay ${i}`));
      bayCount++;
    }
    for (const [name, skills] of Object.entries(d.technicians)) {
      const ids = skills === '*' ? [...serviceTypes.values()] : skills.map((s) => serviceTypes.get(s)!);
      await bus.execute(new CreateTechnicianCommand(tenant.id, dealership.id, name, ids));
      techCount++;
    }
  }

  const owned: { customerId: string; vehicleId: string }[] = [];
  for (const c of seed.customers) {
    const customer = await bus.execute(
      new CreateCustomerCommand(tenant.id, c.fullName, c.email, c.phone ?? null),
    );
    for (const v of c.vehicles) {
      const vehicle = await bus.execute(
        new CreateVehicleCommand(tenant.id, customer.id, makeVin(random), v.make, v.model, v.year),
      );
      owned.push({ customerId: customer.id, vehicleId: vehicle.id });
    }
  }

  // Book appointments on the next 10 working days between 08:00 and 16:30 local time.
  // Some attempts collide and are rejected by the availability check, which is expected.
  const days = nextWorkingDays(seed.timezone, 10);
  const serviceTypeIds = [...serviceTypes.values()];
  const booked: string[] = [];
  let rejected = 0;
  for (let i = 0; i < seed.appointmentAttempts; i++) {
    const { customerId, vehicleId } = random.pick(owned);
    const start = random.pick(days).set({ hour: random.int(8, 16), minute: random.pick([0, 30]) });
    try {
      const appointment = await bus.execute(
        new CreateAppointmentCommand(
          ctx,
          customerId,
          vehicleId,
          random.pick(serviceTypeIds),
          random.pick(dealershipIds),
          start.toISO({ includeOffset: false, suppressMilliseconds: true })!,
          random.next() < 0.2 ? 'Customer will wait on site' : null,
        ),
      );
      booked.push(appointment.id);
    } catch (e) {
      if (!(e instanceof ConflictException)) throw e;
      rejected++;
    }
  }

  // Cancel a few so the demo shows every status.
  const toCancel = booked.filter((_, i) => i % 7 === 3);
  for (const id of toCancel) await bus.execute(new CancelAppointmentCommand(ctx, id));

  // Bookings start as PENDING_PAYMENT. Mark most as paid, written directly instead of through the
  // payment worker and Kafka, so seeding needs neither. The rest stay pending for the payment demo.
  const open = booked.filter((id) => !toCancel.includes(id));
  const paid = open.filter((_, i) => i % 5 !== 1);
  if (paid.length) {
    await dataSource.manager.update(
      Appointment,
      { tenantId: tenant.id, id: In(paid) },
      { status: AppointmentStatus.CONFIRMED },
    );
    await dataSource.manager.update(
      Payment,
      { tenantId: tenant.id, appointmentId: In(paid) },
      { status: PaymentStatus.SUCCESS },
    );
  }

  logger.log(
    `${seed.companyName} (${seed.timezone}): ${seed.dealerships.length} dealerships, ` +
      `${bayCount} bays, ${techCount} technicians, ${seed.customers.length} customers, ` +
      `${owned.length} vehicles, ${booked.length} appointments ` +
      `(${paid.length} confirmed, ${open.length - paid.length} pending payment, ${toCancel.length} cancelled, ` +
      `${rejected} attempts rejected as unavailable) – tenant id ${tenant.id}`,
  );
}

async function main() {
  const reset = process.argv.includes('--reset');
  if (DB_PATH !== ':memory:') mkdirSync(dirname(DB_PATH), { recursive: true });

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn', 'log'] });
  try {
    const dataSource = app.get<DataSource>(getDataSourceToken());
    if (reset) {
      await dataSource.dropDatabase();
      logger.log('Dropped all data');
    }
    const applied = await dataSource.runMigrations({ transaction: 'each' });
    if (applied.length) logger.log(`Applied ${applied.length} migration(s)`);

    const existing = new Set((await dataSource.getRepository(Tenant).find()).map((t) => t.companyName));
    const bus = app.get(CommandBus);
    for (const [index, seed] of TENANTS.entries()) {
      if (existing.has(seed.companyName)) {
        logger.log(`${seed.companyName} already exists, skipping (use --reset to reseed)`);
        continue;
      }
      await seedTenant(bus, dataSource, seed, index);
    }
  } finally {
    await app.close();
  }
}

main().catch((e) => {
  logger.error(e);
  process.exit(1);
});
