import { ConflictException, NotFoundException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { OPEN_PAYMENT_STATUSES } from './payment-status.enum';
import { Payment } from './payment.entity';

/** Loads the payment of an appointment inside a tenant, or throws 404. */
export async function findPaymentOrFail(
  manager: EntityManager,
  tenantId: string,
  appointmentId: string,
): Promise<Payment> {
  const payment = await manager.findOneBy(Payment, { tenantId, appointmentId });
  if (!payment) {
    throw new NotFoundException(`Payment of appointment ${appointmentId} not found`);
  }
  return payment;
}

/** Like findPaymentOrFail, and throws 409 when the payment is already closed (success / reject). */
export async function findOpenPaymentOrFail(
  manager: EntityManager,
  tenantId: string,
  appointmentId: string,
): Promise<Payment> {
  const payment = await findPaymentOrFail(manager, tenantId, appointmentId);
  if (!OPEN_PAYMENT_STATUSES.includes(payment.status)) {
    throw new ConflictException(`Payment of appointment ${appointmentId} is already ${payment.status}`);
  }
  return payment;
}
