import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Dealership } from '../../dealership.entity';

export class CreateDealershipCommand extends Command<Dealership> {
  constructor(
    public readonly tenantId: string,
    public readonly name: string,
    public readonly address: string | null,
  ) {
    super();
  }
}

@CommandHandler(CreateDealershipCommand)
export class CreateDealershipHandler implements ICommandHandler<CreateDealershipCommand> {
  constructor(@InjectRepository(Dealership) private readonly dealerships: Repository<Dealership>) {}

  execute({ tenantId, name, address }: CreateDealershipCommand): Promise<Dealership> {
    return this.dealerships.save(this.dealerships.create({ tenantId, name, address }));
  }
}
