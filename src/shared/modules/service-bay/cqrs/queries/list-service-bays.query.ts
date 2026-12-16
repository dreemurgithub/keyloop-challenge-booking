import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Page, toPage } from '../../../../pagination/paginated';
import { PageRequest, toSkipTake } from '../../../../pagination/pagination.dto';
import { ServiceBay } from '../../service-bay.entity';

export class ListServiceBaysQuery extends Query<Page<ServiceBay>> {
  constructor(
    public readonly tenantId: string,
    public readonly pageRequest: PageRequest,
    public readonly dealershipId?: string,
  ) {
    super();
  }
}

@QueryHandler(ListServiceBaysQuery)
export class ListServiceBaysHandler implements IQueryHandler<ListServiceBaysQuery> {
  constructor(@InjectRepository(ServiceBay) private readonly bays: Repository<ServiceBay>) {}

  async execute({ tenantId, pageRequest, dealershipId }: ListServiceBaysQuery): Promise<Page<ServiceBay>> {
    const result = await this.bays.findAndCount({
      where: { tenantId, ...(dealershipId && { dealershipId }) },
      order: { name: 'ASC', id: 'ASC' },
      ...toSkipTake(pageRequest),
    });
    return toPage(result, pageRequest);
  }
}
