import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { TenantContext } from '../../../../tenancy/tenant-context';
import { PaymentProducer } from '../../../../../worker/payment/payment.producer';
import { PaymentJobName } from '../../../../../worker/payment/payment.queue';
import { findPaymentOrFail } from '../../find-payment';
import { PaymentView, toPaymentView } from '../../payment.view';

/**
 * The payment of an appointment, and whether a job is still in flight for it. The frontend polls
 * it while the payment is open, and keeps pay / wait / reject disabled while `processing`.
 */
export class GetPaymentQuery extends Query<PaymentView> {
  constructor(
    public readonly tenant: TenantContext,
    public readonly appointmentId: string,
  ) {
    super();
  }
}

@QueryHandler(GetPaymentQuery)
export class GetPaymentHandler implements IQueryHandler<GetPaymentQuery> {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly producer: PaymentProducer,
  ) {}

  async execute({ tenant, appointmentId }: GetPaymentQuery): Promise<PaymentView> {
    const payment = await findPaymentOrFail(this.dataSource.manager, tenant.id, appointmentId);
    const processing = await this.producer.isQueued(Object.values(PaymentJobName), {
      tenantId: tenant.id,
      appointmentId,
    });
    return toPaymentView(payment, processing);
  }
}
