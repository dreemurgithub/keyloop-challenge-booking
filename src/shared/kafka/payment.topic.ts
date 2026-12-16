import { PaymentRequestTime, PaymentStatus } from '../modules/payment/payment-status.enum';

/** Kafka topic for payment changes. Produced by the payment worker, consumed by the appointment worker. */
export const PAYMENT_TOPIC = 'Payment';

/** Value of a message on the Payment topic (JSON). The message key is the appointmentId. */
export interface PaymentEvent {
  tenantId: string;
  appointmentId: string;
  status: PaymentStatus;
  requestTime: PaymentRequestTime;
}

const STATUSES = new Set<string>(Object.values(PaymentStatus));

/** Parses a message value, or returns null when it isn't a PaymentEvent. */
export function parsePaymentEvent(raw: Buffer | null): PaymentEvent | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw.toString()) as Partial<PaymentEvent>;
    if (
      typeof v.tenantId === 'string' &&
      typeof v.appointmentId === 'string' &&
      typeof v.status === 'string' &&
      STATUSES.has(v.status) &&
      (v.requestTime === 1 || v.requestTime === 2 || v.requestTime === 3)
    ) {
      return v as PaymentEvent;
    }
  } catch {
    // not JSON
  }
  return null;
}
