import { ConflictException } from '@nestjs/common';
import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { UnitOfWork } from '../../../../database/unit-of-work';
import { TenantContext } from '../../../../tenancy/tenant-context';
import { PaymentProducer } from '../../../../../worker/payment/payment.producer';
import { PaymentJobName, PayResult } from '../../../../../worker/payment/payment.queue';
import { findOpenPaymentOrFail } from '../../find-payment';
import { PaymentStatus } from '../../payment-status.enum';
import { Payment } from '../../payment.entity';

/**
 * Asks to pay an appointment. The payment goes (back) to `pending` and a `pay` job is queued; the
 * result (success or failed) comes later, so poll GET /appointments/:id/payment. After `failed`,
 * pay again. Answers 409 while the previous pay job is still in flight: it would drop the new one
 * and leave the payment pending.
 */
export class PayAppointmentCommand extends Command<Payment> {
  constructor(
    public readonly tenant: TenantContext,
    public readonly appointmentId: string,
    /**
     * Test only: the result the pay job sets instead of a random one. The controller never passes
     * it, so API payments stay random.
     */
    public readonly forcedResult?: PayResult,
  ) {
    super();
  }
}

@CommandHandler(PayAppointmentCommand)
export class PayAppointmentHandler implements ICommandHandler<PayAppointmentCommand> {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly producer: PaymentProducer,
  ) {}

  async execute({ tenant, appointmentId, forcedResult }: PayAppointmentCommand): Promise<Payment> {
    const data = { tenantId: tenant.id, appointmentId };
    if (await this.producer.isQueued([PaymentJobName.Pay], data)) {
      throw new ConflictException(
        `The last payment of appointment ${appointmentId} is still being processed, try again shortly`,
      );
    }
    const payment = await this.unitOfWork.run(async (manager) => {
      const found = await findOpenPaymentOrFail(manager, tenant.id, appointmentId);
      found.status = PaymentStatus.PENDING;
      return manager.save(found);
    });
    await this.producer.enqueue(PaymentJobName.Pay, { ...data, ...(forcedResult && { forcedResult }) });
    return payment;
  }
}
