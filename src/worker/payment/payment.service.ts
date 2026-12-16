import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { UnrecoverableError } from 'bullmq';
import { DataSource, In } from 'typeorm';
import { PaymentEvent } from '../../shared/kafka/payment.topic';
import {
  MAX_PAYMENT_REQUEST_TIME,
  OPEN_PAYMENT_STATUSES,
  PaymentRequestTime,
  PaymentStatus,
} from '../../shared/modules/payment/payment-status.enum';
import { Payment } from '../../shared/modules/payment/payment.entity';
import { PaymentJobData } from './payment.queue';

/**
 * Database operations of payment jobs. Every write is a single guarded UPDATE, so it is atomic even
 * with several worker processes, and a closed payment (success / reject) never changes again.
 * Each method returns the payment as it is afterwards, ready to publish.
 */
@Injectable()
export class PaymentService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async find({ tenantId, appointmentId }: PaymentJobData): Promise<PaymentEvent> {
    const payment = await this.dataSource.manager.findOneBy(Payment, { tenantId, appointmentId });
    if (!payment) {
      // Retrying won't create it.
      throw new UnrecoverableError(`No payment for appointment ${appointmentId}, tenant ${tenantId}`);
    }
    return toEvent(payment);
  }

  isOpen(event: PaymentEvent): boolean {
    return OPEN_PAYMENT_STATUSES.includes(event.status);
  }

  /** Sets the result of a pay request, unless the payment was closed meanwhile. */
  async setPayResult(data: PaymentJobData, result: PaymentStatus): Promise<PaymentEvent> {
    await this.openPayments(data).set({ status: result }).execute();
    return this.find(data);
  }

  /** requestTime + 1, back to pending; when it reaches the maximum the payment is rejected. */
  async wait(data: PaymentJobData): Promise<PaymentEvent> {
    await this.openPayments(data)
      .andWhere('requestTime < :max', { max: MAX_PAYMENT_REQUEST_TIME })
      .set({
        requestTime: () => 'requestTime + 1',
        // SET reads the old requestTime, hence + 1.
        status: () =>
          `CASE WHEN requestTime + 1 >= ${MAX_PAYMENT_REQUEST_TIME} ` +
          `THEN '${PaymentStatus.REJECT}' ELSE '${PaymentStatus.PENDING}' END`,
      })
      .execute();
    return this.find(data);
  }

  async reject(data: PaymentJobData): Promise<PaymentEvent> {
    await this.openPayments(data).set({ status: PaymentStatus.REJECT }).execute();
    return this.find(data);
  }

  /** UPDATE of the job's payment, only while it is still open. */
  private openPayments({ tenantId, appointmentId }: PaymentJobData) {
    return this.dataSource
      .createQueryBuilder()
      .update(Payment)
      .where({ tenantId, appointmentId, status: In([...OPEN_PAYMENT_STATUSES]) });
  }
}

function toEvent(payment: Payment): PaymentEvent {
  return {
    tenantId: payment.tenantId,
    appointmentId: payment.appointmentId,
    status: payment.status,
    requestTime: payment.requestTime as PaymentRequestTime,
  };
}
