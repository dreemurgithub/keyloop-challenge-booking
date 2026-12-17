import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  ApiAcceptedResponse,
  ApiConflictResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentTenant } from '../../tenancy/current-tenant.decorator';
import { TenantContext } from '../../tenancy/tenant-context';
import { TenantScoped } from '../../tenancy/tenant-scoped.decorator';
import { PayAppointmentCommand } from './cqrs/commands/pay-appointment.command';
import { RejectPaymentCommand } from './cqrs/commands/reject-payment.command';
import { WaitPaymentCommand } from './cqrs/commands/wait-payment.command';
import { GetPaymentQuery } from './cqrs/queries/get-payment.query';
import { Payment } from './payment.entity';
import { PaymentView } from './payment.view';

/**
 * Payment of an appointment. pay / wait / reject only queue a job on the payment queue and answer
 * 202; poll GET for the result.
 */
@ApiTags('Appointments')
@TenantScoped()
@Controller('appointments/:id/payment')
export class PaymentController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Payment of an appointment (poll it while pending or failed)' })
  @ApiOkResponse({ type: PaymentView })
  get(@CurrentTenant() tenant: TenantContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.queryBus.execute(new GetPaymentQuery(tenant, id));
  }

  @Post('pay')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Pay an appointment',
    description:
      'Sets the payment to pending and queues a pay job. About 3 seconds later it becomes ' +
      'success (the appointment is confirmed) or failed (pay again), at random.',
  })
  @ApiAcceptedResponse({ type: Payment })
  @ApiConflictResponse({
    description: 'The payment is already success or reject, or the last pay job is still in flight',
  })
  pay(@CurrentTenant() tenant: TenantContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.commandBus.execute(new PayAppointmentCommand(tenant, id));
  }

  @Post('wait')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Ask for more time to pay',
    description: 'Queues a wait job: requestTime + 1. At 3 the payment is rejected and the appointment cancelled.',
  })
  @ApiAcceptedResponse({ type: Payment, description: 'The payment before the change' })
  @ApiConflictResponse({ description: 'The payment is already success or reject' })
  wait(@CurrentTenant() tenant: TenantContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.commandBus.execute(new WaitPaymentCommand(tenant, id));
  }

  @Post('reject')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Refuse to pay: queues a reject job, which cancels the appointment' })
  @ApiAcceptedResponse({ type: Payment, description: 'The payment before the change' })
  @ApiConflictResponse({ description: 'The payment is already success or reject' })
  reject(@CurrentTenant() tenant: TenantContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.commandBus.execute(new RejectPaymentCommand(tenant, id));
  }
}
