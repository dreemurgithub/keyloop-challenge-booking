import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { TenantContext } from '../../../../tenancy/tenant-context';
import { PaymentProducer } from '../../../../../worker/payment/payment.producer';
import { PaymentJobName } from '../../../../../worker/payment/payment.queue';
import { findOpenPaymentOrFail } from '../../find-payment';
import { Payment } from '../../payment.entity';

/**
 * The customer asks for more time. A `wait` job adds 1 to requestTime; when it reaches 3 the
 * payment is rejected and the appointment cancelled. Returns the payment before the change.
 */
export class WaitPaymentCommand extends Command<Payment> {
  constructor(
    public readonly tenant: TenantContext,
    public readonly appointmentId: string,
  ) {
    super();
  }
}

@CommandHandler(WaitPaymentCommand)
export class WaitPaymentHandler implements ICommandHandler<WaitPaymentCommand> {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly producer: PaymentProducer,
  ) {}

  async execute({ tenant, appointmentId }: WaitPaymentCommand): Promise<Payment> {
    const payment = await findOpenPaymentOrFail(this.dataSource.manager, tenant.id, appointmentId);
    await this.producer.enqueue(PaymentJobName.Wait, { tenantId: tenant.id, appointmentId });
    return payment;
  }
}
