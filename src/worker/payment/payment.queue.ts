import { PaymentStatus } from '../../shared/modules/payment/payment-status.enum';

export const PAYMENT_QUEUE = 'payment';

/** How many payment jobs one worker process runs at the same time. */
export const PAYMENT_CONCURRENCY = 5;

/** How long the fake payment gateway takes to answer a pay request. */
export const PAY_DELAY_MS = 3000;

/** Chance that a pay request fails. */
export const PAY_FAILURE_RATE = 0.5;

/** Job names on the payment queue. Each name needs a handler in PaymentProcessor. */
export const PaymentJobName = {
  /** Charge the customer: after PAY_DELAY_MS, success or failed at random. */
  Pay: 'pay',
  /** The customer asks for more time: requestTime + 1, rejected at 3. */
  Wait: 'wait',
  /** The customer refuses to pay: rejected, which cancels the appointment. */
  Reject: 'reject',
} as const satisfies Record<string, string>;
export type PaymentJobName = (typeof PaymentJobName)[keyof typeof PaymentJobName];

/** Payload of every payment job. Jobs carry ids only and reload state when they run. */
export interface PaymentJobData {
  tenantId: string;
  appointmentId: string;
  /**
   * Test only: the result a pay job sets instead of a random one. The API never sets it
   * (see PayAppointmentCommand).
   */
  forcedResult?: PayResult;
}

/** What a pay request can end in. */
export type PayResult = PaymentStatus.SUCCESS | PaymentStatus.FAILED;
