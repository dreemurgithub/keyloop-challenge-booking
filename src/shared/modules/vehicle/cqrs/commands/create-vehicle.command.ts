import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { findInTenantOrFail } from '../../../../database/find-in-tenant';
import { Customer } from '../../../customer/customer.entity';
import { Vehicle } from '../../vehicle.entity';

export class CreateVehicleCommand extends Command<Vehicle> {
  constructor(
    public readonly tenantId: string,
    public readonly customerId: string,
    public readonly vin: string,
    public readonly make: string,
    public readonly model: string,
    public readonly year: number,
  ) {
    super();
  }
}

@CommandHandler(CreateVehicleCommand)
export class CreateVehicleHandler implements ICommandHandler<CreateVehicleCommand> {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async execute(command: CreateVehicleCommand): Promise<Vehicle> {
    const { tenantId, customerId, vin, make, model, year } = command;
    const manager = this.dataSource.manager;
    await findInTenantOrFail(manager, Customer, tenantId, customerId, 'Customer');
    return manager.save(
      manager.create(Vehicle, { tenantId, customerId, vin: vin.toUpperCase(), make, model, year }),
    );
  }
}
