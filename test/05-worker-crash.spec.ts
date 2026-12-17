import { setTimeout as sleep } from 'node:timers/promises';
import { AppointmentStatus } from '../src/shared/modules/appointment/appointment-status.enum';
import { PayAppointmentCommand } from '../src/shared/modules/payment/cqrs/commands/pay-appointment.command';
import { PaymentStatus } from '../src/shared/modules/payment/payment-status.enum';
import { TenantContext } from '../src/shared/tenancy/tenant-context';
import { WorkerGroup } from '../src/worker/worker-group';
import { bootApp, TestApp } from './helpers/app';
import { book, statuses } from './helpers/booking';
import { assertNoOtherWorkers } from './helpers/infra';
import { pausePm2Workers } from './helpers/pm2';
import { WorkerProcess } from './helpers/processes';
import { capacities, freeSlot, seededTenant, vehicles } from './helpers/seeded';
import { waitFor } from './helpers/wait-for';

/**
 * worker-appointment crashes while worker-payment keeps working. The success event waits in Kafka
 * (the consumer group's offset was not committed past it) and confirms the appointment once
 * worker-appointment is back.
 */
describe('worker-appointment crash', () => {
  const paymentWorker = new WorkerProcess(WorkerGroup.Payment);
  const appointmentWorker = new WorkerProcess(WorkerGroup.Appointment);
  let t: TestApp;
  let tenant: TenantContext;

  let resumePm2Workers = () => {};

  beforeAll(async () => {
    // PM2's workers would take this file's jobs and Kafka messages: stop them while it runs.
    resumePm2Workers = pausePm2Workers();
    await assertNoOtherWorkers();
    t = await bootApp();
    tenant = await seededTenant(t.dataSource, 'Pacific Car Care');
    await Promise.all([paymentWorker.start(), appointmentWorker.start()]);
  }, 240_000);

  afterAll(async () => {
    await Promise.all([paymentWorker.stop(), appointmentWorker.stop()]);
    await t?.close();
    resumePm2Workers();
  }, 60_000);

  it('confirms the appointment after worker-appointment restarts', async () => {
    const [capacity] = await capacities(t.dataSource, tenant.id);
    const [car] = await vehicles(t.dataSource, tenant.id);
    const appointment = await book(t, tenant, capacity, car, await freeSlot(t, tenant, capacity));

    // Crash: SIGKILL, so no graceful shutdown and no leaving the consumer group.
    await appointmentWorker.kill();

    await t.commands.execute(new PayAppointmentCommand(tenant, appointment.id, PaymentStatus.SUCCESS));

    // worker-payment still works: the payment succeeds and is published to Kafka...
    await waitFor(
      async () => (await statuses(t, tenant.id, appointment.id)).payment === PaymentStatus.SUCCESS,
      { timeoutMs: 60_000, what: `payment of ${appointment.id} to succeed` },
    );
    // It logs once the event is on Kafka, which comes after the database write.
    await waitFor(
      () => paymentWorker.logs.includes(`pay → success (requestTime 1) for appointment ${appointment.id}`),
      { timeoutMs: 30_000, what: 'worker-payment to publish the success event' },
    );

    // ...but nobody consumes it, so the appointment is not confirmed yet.
    await sleep(3_000);
    expect((await statuses(t, tenant.id, appointment.id)).appointment).toBe(AppointmentStatus.PENDING_PAYMENT);

    await appointmentWorker.start();

    // Kafka hands the group's partitions to the new process once the dead member's session
    // expires (sessionTimeout, 30 s by default), so this can take a while.
    await waitFor(
      async () => (await statuses(t, tenant.id, appointment.id)).appointment === AppointmentStatus.CONFIRMED,
      { timeoutMs: 120_000, intervalMs: 1_000, what: `appointment ${appointment.id} to be CONFIRMED` },
    );
    expect(appointmentWorker.logs).toContain(`for appointment ${appointment.id}, tenant ${tenant.id} → appointment CONFIRMED`);
  }, 240_000);
});
