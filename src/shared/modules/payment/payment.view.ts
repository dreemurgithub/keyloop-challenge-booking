import { ApiProperty } from '@nestjs/swagger';
import { Payment } from './payment.entity';

/** A payment plus whether a pay / wait / reject job is still in flight for it. */
export class PaymentView extends Payment {
  @ApiProperty({
    description:
      'A pay / wait / reject job is still waiting or running. pay answers 409 until it is false.',
  })
  processing: boolean;
}

export function toPaymentView(payment: Payment, processing: boolean): PaymentView {
  return Object.assign(payment, { processing });
}
