import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentProducerModule } from '../../../worker/payment/payment-producer.module';
import { PayAppointmentHandler } from './cqrs/commands/pay-appointment.command';
import { RejectPaymentHandler } from './cqrs/commands/reject-payment.command';
import { WaitPaymentHandler } from './cqrs/commands/wait-payment.command';
import { GetPaymentHandler } from './cqrs/queries/get-payment.query';
import { PaymentController } from './payment.controller';
import { Payment } from './payment.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Payment]), PaymentProducerModule],
  controllers: [PaymentController],
  providers: [PayAppointmentHandler, WaitPaymentHandler, RejectPaymentHandler, GetPaymentHandler],
})
export class PaymentModule {}
