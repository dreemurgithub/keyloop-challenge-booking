import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CreateCustomerHandler } from './cqrs/commands/create-customer.command';
import { ListCustomersHandler } from './cqrs/queries/list-customers.query';
import { CustomerController } from './customer.controller';
import { Customer } from './customer.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Customer])],
  controllers: [CustomerController],
  providers: [CreateCustomerHandler, ListCustomersHandler],
})
export class CustomerModule {}
