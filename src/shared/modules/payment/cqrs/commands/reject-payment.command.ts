import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { TenantContext } from '../../../../tenancy/tenant-context';
import { PaymentProducer } from '../../../../../worker/payment/payment.producer';
import { PaymentJobName } from '../../../../../worker/payment/payment.queue';
import { findOpenPaymentOrFail } from '../../find-payment';
import { Payment } from '../../payment.entity';

/**
 * The customer refuses to pay. A `reject` job rejects the payment, which cancels the appointment.
 * Returns the payment before the change.
 */
export class RejectPaymentCommand extends Command<Payment> {
  constructor(
    public readonly tenant: TenantContext,
    public readonly appointmentId: string,
  ) {
    super();
  }
}

@CommandHandler(RejectPaymentCommand)
export class RejectPaymentHandler implements ICommandHandler<RejectPaymentCommand> {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly producer: PaymentProducer,
  ) {}

  async execute({ tenant, appointmentId }: RejectPaymentCommand): Promise<Payment> {
    const payment = await findOpenPaymentOrFail(this.dataSource.manager, tenant.id, appointmentId);
    await this.producer.enqueue(PaymentJobName.Reject, { tenantId: tenant.id, appointmentId });
    return payment;
  }
}
