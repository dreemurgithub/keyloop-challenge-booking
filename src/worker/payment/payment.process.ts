import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job, UnrecoverableError } from 'bullmq';
import { setTimeout as sleep } from 'node:timers/promises';
import { KafkaService } from '../../shared/kafka/kafka.service';
import { PAYMENT_TOPIC, PaymentEvent } from '../../shared/kafka/payment.topic';
import { PaymentStatus } from '../../shared/modules/payment/payment-status.enum';
import {
  PAY_DELAY_MS,
  PAY_FAILURE_RATE,
  PAYMENT_CONCURRENCY,
  PAYMENT_QUEUE,
  PaymentJobData,
  PaymentJobName,
} from './payment.queue';
import { PaymentService } from './payment.service';

type JobHandler = (job: Job<PaymentJobData>) => Promise<PaymentEvent>;

/**
 * Runs payment jobs, then publishes the payment as it is afterwards on the Kafka "Payment" topic.
 * The state is published even when the job changed nothing (e.g. pay on a rejected payment), so a
 * retry after a failed publish still delivers it. The consumer ignores repeats.
 */
@Processor(PAYMENT_QUEUE, { concurrency: PAYMENT_CONCURRENCY })
export class PaymentProcessor extends WorkerHost {
  private readonly logger = new Logger(PaymentProcessor.name);

  private readonly handlers: Record<PaymentJobName, JobHandler> = {
    [PaymentJobName.Pay]: (job) => this.pay(job.data),
    [PaymentJobName.Wait]: (job) => this.payments.wait(job.data),
    [PaymentJobName.Reject]: (job) => this.payments.reject(job.data),
  };

  constructor(
    private readonly payments: PaymentService,
    private readonly kafka: KafkaService,
  ) {
    super();
  }

  async process(job: Job<PaymentJobData>): Promise<PaymentEvent> {
    // The worker sees any name in Redis, so look it up as a plain string.
    const handler = (this.handlers as Record<string, JobHandler | undefined>)[job.name];
    if (!handler) {
      throw new UnrecoverableError(`No handler for payment job "${job.name}"`);
    }
    const event = await handler(job);
    await this.kafka.send(PAYMENT_TOPIC, event.appointmentId, event);
    this.logger.log(
      `${job.name} → ${event.status} (requestTime ${event.requestTime}) for appointment ` +
        `${event.appointmentId}, tenant ${event.tenantId}`,
    );
    return event;
  }

  /** Fake payment gateway: answers after PAY_DELAY_MS, failing at random unless the job forces a result. */
  private async pay(data: PaymentJobData): Promise<PaymentEvent> {
    const before = await this.payments.find(data);
    if (!this.payments.isOpen(before)) return before;
    await sleep(PAY_DELAY_MS);
    const result =
      data.forcedResult ??
      (Math.random() < PAY_FAILURE_RATE ? PaymentStatus.FAILED : PaymentStatus.SUCCESS);
    return this.payments.setPayResult(data, result);
  }
}
