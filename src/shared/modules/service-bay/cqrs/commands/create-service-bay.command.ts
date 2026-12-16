import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { findInTenantOrFail } from '../../../../database/find-in-tenant';
import { Dealership } from '../../../dealership/dealership.entity';
import { ServiceBay } from '../../service-bay.entity';

export class CreateServiceBayCommand extends Command<ServiceBay> {
  constructor(
    public readonly tenantId: string,
    public readonly dealershipId: string,
    public readonly name: string,
  ) {
    super();
  }
}

@CommandHandler(CreateServiceBayCommand)
export class CreateServiceBayHandler implements ICommandHandler<CreateServiceBayCommand> {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async execute({ tenantId, dealershipId, name }: CreateServiceBayCommand): Promise<ServiceBay> {
    const manager = this.dataSource.manager;
    await findInTenantOrFail(manager, Dealership, tenantId, dealershipId, 'Dealership');
    return manager.save(manager.create(ServiceBay, { tenantId, dealershipId, name }));
  }
}
