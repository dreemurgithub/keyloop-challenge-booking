import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { TenantContext } from '../../../../tenancy/tenant-context';
import { findPaymentOrFail } from '../../find-payment';
import { Payment } from '../../payment.entity';

/** The payment of an appointment. The frontend polls it while the payment is open. */
export class GetPaymentQuery extends Query<Payment> {
  constructor(
    public readonly tenant: TenantContext,
    public readonly appointmentId: string,
  ) {
    super();
  }
}

@QueryHandler(GetPaymentQuery)
export class GetPaymentHandler implements IQueryHandler<GetPaymentQuery> {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  execute({ tenant, appointmentId }: GetPaymentQuery): Promise<Payment> {
    return findPaymentOrFail(this.dataSource.manager, tenant.id, appointmentId);
  }
}
