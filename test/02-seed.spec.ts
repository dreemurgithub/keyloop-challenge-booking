import { AppointmentStatus } from '../src/shared/modules/appointment/appointment-status.enum';
import { Appointment } from '../src/shared/modules/appointment/appointment.entity';
import { Customer } from '../src/shared/modules/customer/customer.entity';
import { Dealership } from '../src/shared/modules/dealership/dealership.entity';
import { PaymentStatus } from '../src/shared/modules/payment/payment-status.enum';
import { Payment } from '../src/shared/modules/payment/payment.entity';
import { ServiceBay } from '../src/shared/modules/service-bay/service-bay.entity';
import { ServiceType } from '../src/shared/modules/service-type/service-type.entity';
import { Technician } from '../src/shared/modules/technician/technician.entity';
import { Tenant } from '../src/shared/modules/tenant/tenant.entity';
import { Vehicle } from '../src/shared/modules/vehicle/vehicle.entity';
import { SERVICE_TYPES, TENANTS } from '../src/seed/seed-data';
import { bootApp, TestApp } from './helpers/app';
import { runTs } from './helpers/processes';

/** Payment status each appointment status goes with in the seed. */
const PAYMENT_OF: Record<AppointmentStatus, PaymentStatus> = {
  [AppointmentStatus.CONFIRMED]: PaymentStatus.SUCCESS,
  [AppointmentStatus.PENDING_PAYMENT]: PaymentStatus.PENDING,
  [AppointmentStatus.CANCELLED]: PaymentStatus.REJECT,
};

/**
 * Seeds the test database (DB_PATH = data/test.sqlite) with `npm run seed -- --reset`.
 * The later spec files book and pay on these tenants.
 */
describe('seed', () => {
  let t: TestApp;

  beforeAll(async () => {
    const output = await runTs('src/seed/seed.ts', ['--reset']);
    expect(output.match(/tenant id /g)).toHaveLength(TENANTS.length);
    t = await bootApp();
  }, 300_000);

  afterAll(() => t?.close());

  it('creates every demo tenant', async () => {
    const tenants = await t.dataSource.manager.find(Tenant);
    expect(tenants.map((x) => x.companyName).sort()).toEqual(TENANTS.map((x) => x.companyName).sort());
  });

  describe.each(TENANTS)('$companyName', (seed) => {
    let tenantId: string;
    let appointments: Appointment[];

    beforeAll(async () => {
      const tenant = await t.dataSource.manager.findOneByOrFail(Tenant, { companyName: seed.companyName });
      expect(tenant.timezone).toBe(seed.timezone);
      tenantId = tenant.id;
      appointments = await t.dataSource.manager.findBy(Appointment, { tenantId });
    });

    it('creates its resources', async () => {
      const m = t.dataSource.manager;
      const count = <T extends { tenantId: string }>(entity: new () => T) =>
        m.countBy(entity, { tenantId } as never);

      expect(await count(ServiceType)).toBe(SERVICE_TYPES.length);
      expect(await count(Dealership)).toBe(seed.dealerships.length);
      expect(await count(ServiceBay)).toBe(seed.dealerships.reduce((n, d) => n + d.bays, 0));
      expect(await count(Technician)).toBe(
        seed.dealerships.reduce((n, d) => n + Object.keys(d.technicians).length, 0),
      );
      expect(await count(Customer)).toBe(seed.customers.length);
      expect(await count(Vehicle)).toBe(seed.customers.reduce((n, c) => n + c.vehicles.length, 0));
    });

    it('books appointments in every status', () => {
      for (const status of Object.values(AppointmentStatus)) {
        expect(appointments.filter((a) => a.status === status).length).toBeGreaterThan(0);
      }
    });

    it('gives each appointment one payment matching its status', async () => {
      const payments = await t.dataSource.manager.findBy(Payment, { tenantId });
      expect(payments).toHaveLength(appointments.length);
      for (const a of appointments) {
        expect(payments.find((p) => p.appointmentId === a.id)?.status).toBe(PAYMENT_OF[a.status]);
      }
    });
  });

  it('skips existing tenants when run again without --reset', async () => {
    const before = await t.dataSource.manager.count(Appointment);
    const output = await runTs('src/seed/seed.ts');
    expect(output.match(/already exists, skipping/g)).toHaveLength(TENANTS.length);
    expect(await t.dataSource.manager.count(Tenant)).toBe(TENANTS.length);
    expect(await t.dataSource.manager.count(Appointment)).toBe(before);
  }, 120_000);
});
