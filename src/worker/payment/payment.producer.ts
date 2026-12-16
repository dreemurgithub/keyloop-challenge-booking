import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { JobsOptions, Queue } from 'bullmq';
import { PAYMENT_QUEUE, PaymentJobData, PaymentJobName } from './payment.queue';

/** Adds jobs to the payment queue. */
@Injectable()
export class PaymentProducer {
  constructor(
    @InjectQueue(PAYMENT_QUEUE)
    private readonly queue: Queue<PaymentJobData, unknown, PaymentJobName>,
  ) {}

  /**
   * Enqueues `name` for one appointment. While a job with the same name is waiting or running for
   * that appointment, a new one is dropped (a double click doesn't pay twice). Once it has finished,
   * the same task can be queued again, e.g. pay after a failed payment.
   */
  async enqueue(name: PaymentJobName, data: PaymentJobData, options?: JobsOptions): Promise<void> {
    await this.queue.add(name, data, {
      deduplication: { id: `${name}:${data.tenantId}:${data.appointmentId}` },
      ...options,
    });
  }
}
