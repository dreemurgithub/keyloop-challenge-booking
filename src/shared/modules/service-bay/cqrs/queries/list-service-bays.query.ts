import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ServiceBay } from '../../service-bay.entity';

export class ListServiceBaysQuery extends Query<ServiceBay[]> {
  constructor(
    public readonly tenantId: string,
    public readonly dealershipId?: string,
  ) {
    super();
  }
}

@QueryHandler(ListServiceBaysQuery)
export class ListServiceBaysHandler implements IQueryHandler<ListServiceBaysQuery> {
  constructor(@InjectRepository(ServiceBay) private readonly bays: Repository<ServiceBay>) {}

  execute({ tenantId, dealershipId }: ListServiceBaysQuery): Promise<ServiceBay[]> {
    return this.bays.find({ where: { tenantId, ...(dealershipId && { dealershipId }) }, order: { name: 'ASC' } });
  }
}
