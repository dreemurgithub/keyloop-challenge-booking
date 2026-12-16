import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vehicle } from '../../vehicle.entity';

export class ListVehiclesQuery extends Query<Vehicle[]> {
  constructor(
    public readonly tenantId: string,
    public readonly customerId?: string,
  ) {
    super();
  }
}

@QueryHandler(ListVehiclesQuery)
export class ListVehiclesHandler implements IQueryHandler<ListVehiclesQuery> {
  constructor(@InjectRepository(Vehicle) private readonly vehicles: Repository<Vehicle>) {}

  execute({ tenantId, customerId }: ListVehiclesQuery): Promise<Vehicle[]> {
    return this.vehicles.find({ where: { tenantId, ...(customerId && { customerId }) }, order: { createdAt: 'ASC' } });
  }
}
