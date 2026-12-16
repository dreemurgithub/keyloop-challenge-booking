/** Status of an appointment's payment. The same values travel on the Kafka "Payment" topic. */
export enum PaymentStatus {
  /** Waiting for the customer to pay, or a pay request is being processed. */
  PENDING = 'pending',
  /** The last pay attempt failed. The customer can pay again. */
  FAILED = 'failed',
  /** Rejected by the customer, or the wait limit was reached. The appointment is cancelled. */
  REJECT = 'reject',
  /** Paid. The appointment is confirmed. */
  SUCCESS = 'success',
}

/** Statuses that still accept pay / wait / reject. */
export const OPEN_PAYMENT_STATUSES: readonly PaymentStatus[] = [
  PaymentStatus.PENDING,
  PaymentStatus.FAILED,
];

/** requestTime starts at 1. Each wait adds 1; reaching this value rejects the payment. */
export const MAX_PAYMENT_REQUEST_TIME = 3;

export type PaymentRequestTime = 1 | 2 | 3;
