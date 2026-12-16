import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from '../../customer.entity';

export class CreateCustomerCommand extends Command<Customer> {
  constructor(
    public readonly tenantId: string,
    public readonly fullName: string,
    public readonly email: string,
    public readonly phone: string | null,
  ) {
    super();
  }
}

@CommandHandler(CreateCustomerCommand)
export class CreateCustomerHandler implements ICommandHandler<CreateCustomerCommand> {
  constructor(@InjectRepository(Customer) private readonly customers: Repository<Customer>) {}

  execute({ tenantId, fullName, email, phone }: CreateCustomerCommand): Promise<Customer> {
    return this.customers.save(
      this.customers.create({ tenantId, fullName, email: email.toLowerCase(), phone }),
    );
  }
}
