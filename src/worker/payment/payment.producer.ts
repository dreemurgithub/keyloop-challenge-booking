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
    await this.queue.add(name, data, { deduplication: { id: dedupId(name, data) }, ...options });
  }

  /**
   * Whether a job of any of `names` is still waiting or running for the appointment. The worker
   * writes the payment before it publishes it, so a job can still be running after the payment
   * changed: until it finishes, enqueue of the same name is dropped.
   */
  async isQueued(names: PaymentJobName[], data: PaymentJobData): Promise<boolean> {
    const ids = await Promise.all(names.map((name) => this.queue.getDeduplicationJobId(dedupId(name, data))));
    return ids.some((id) => id !== null);
  }
}

function dedupId(name: PaymentJobName, { tenantId, appointmentId }: PaymentJobData): string {
  return `${name}:${tenantId}:${appointmentId}`;
}
