import { AppointmentStatus } from '../src/shared/modules/appointment/appointment-status.enum';
import { AppointmentView } from '../src/shared/modules/appointment/appointment.view';
import { PayAppointmentCommand } from '../src/shared/modules/payment/cqrs/commands/pay-appointment.command';
import { PaymentStatus } from '../src/shared/modules/payment/payment-status.enum';
import { Vehicle } from '../src/shared/modules/vehicle/vehicle.entity';
import { TenantContext } from '../src/shared/tenancy/tenant-context';
import { WorkerGroup } from '../src/worker/worker-group';
import { bootApp, TestApp } from './helpers/app';
import { book, deleteAppointments, statuses } from './helpers/booking';
import { assertNoOtherWorkers } from './helpers/infra';
import { pausePm2Workers } from './helpers/pm2';
import { WorkerProcess } from './helpers/processes';
import { capacities, Capacity, freeSlot, seededTenant, vehicles } from './helpers/seeded';
import { waitFor } from './helpers/wait-for';

/**
 * The whole payment flow with real processes:
 *   PayAppointmentCommand ─BullMQ─▶ worker-payment ─Kafka "Payment"─▶ worker-appointment ─▶ CONFIRMED
 * The pay job is given its result (forcedResult), instead of the random one the API gets.
 * The appointments it books, and their payments, are hard deleted at the end.
 */
describe('paying an appointment', () => {
  const paymentWorker = new WorkerProcess(WorkerGroup.Payment);
  const appointmentWorker = new WorkerProcess(WorkerGroup.Appointment);
  let t: TestApp;
  let tenant: TenantContext;
  let capacity: Capacity;
  let car: Vehicle;

  /** Appointments this file booked: deleted in afterAll. */
  const booked: string[] = [];

  const bookOne = async (): Promise<AppointmentView> => {
    const appointment = await book(t, tenant, capacity, car, await freeSlot(t, tenant, capacity));
    booked.push(appointment.id);
    return appointment;
  };

  let resumePm2Workers = () => {};

  beforeAll(async () => {
    // PM2's workers would take this file's jobs and Kafka messages: stop them while it runs.
    resumePm2Workers = pausePm2Workers();
    await assertNoOtherWorkers();
    t = await bootApp();
    tenant = await seededTenant(t.dataSource, 'Saigon Motors');
    [capacity] = await capacities(t.dataSource, tenant.id);
    [car] = await vehicles(t.dataSource, tenant.id);
    await Promise.all([paymentWorker.start(), appointmentWorker.start()]);
  }, 240_000);

  afterAll(async () => {
    await Promise.all([paymentWorker.stop(), appointmentWorker.stop()]);
    if (t) {
      await deleteAppointments(t, tenant.id, booked);
      await t.close();
    }
    resumePm2Workers();
  }, 60_000);

  it('confirms the appointment after a successful payment', async () => {
    const appointment = await bookOne();
    expect(await statuses(t, tenant.id, appointment.id)).toEqual({
      appointment: AppointmentStatus.PENDING_PAYMENT,
      payment: PaymentStatus.PENDING,
    });

    await t.commands.execute(new PayAppointmentCommand(tenant, appointment.id, PaymentStatus.SUCCESS));

    await waitFor(
      async () => (await statuses(t, tenant.id, appointment.id)).appointment === AppointmentStatus.CONFIRMED,
      { timeoutMs: 60_000, what: `appointment ${appointment.id} to be CONFIRMED` },
    );
    expect(await statuses(t, tenant.id, appointment.id)).toEqual({
      appointment: AppointmentStatus.CONFIRMED,
      payment: PaymentStatus.SUCCESS,
    });
  });

  it('keeps the appointment pending after a failed payment, and confirms it when paid again', async () => {
    const appointment = await bookOne();

    await t.commands.execute(new PayAppointmentCommand(tenant, appointment.id, PaymentStatus.FAILED));
    await waitFor(
      async () => (await statuses(t, tenant.id, appointment.id)).payment === PaymentStatus.FAILED,
      { timeoutMs: 60_000, what: `payment of ${appointment.id} to be failed` },
    );
    // The appointment worker has handled the "failed" event and left the appointment alone.
    await waitFor(
      () => appointmentWorker.logs.includes(`Payment failed (requestTime 1) for appointment ${appointment.id}`),
      { timeoutMs: 30_000, what: 'worker-appointment to handle the failed payment' },
    );
    expect((await statuses(t, tenant.id, appointment.id)).appointment).toBe(AppointmentStatus.PENDING_PAYMENT);

    await t.commands.execute(new PayAppointmentCommand(tenant, appointment.id, PaymentStatus.SUCCESS));
    await waitFor(
      async () => (await statuses(t, tenant.id, appointment.id)).appointment === AppointmentStatus.CONFIRMED,
      { timeoutMs: 60_000, what: `appointment ${appointment.id} to be CONFIRMED` },
    );
    expect((await statuses(t, tenant.id, appointment.id)).payment).toBe(PaymentStatus.SUCCESS);
  });
});
