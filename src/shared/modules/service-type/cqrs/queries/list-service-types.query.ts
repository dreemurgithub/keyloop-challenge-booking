import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ServiceType } from '../../service-type.entity';

export class ListServiceTypesQuery extends Query<ServiceType[]> {
  constructor(public readonly tenantId: string) {
    super();
  }
}

@QueryHandler(ListServiceTypesQuery)
export class ListServiceTypesHandler implements IQueryHandler<ListServiceTypesQuery> {
  constructor(@InjectRepository(ServiceType) private readonly types: Repository<ServiceType>) {}

  execute({ tenantId }: ListServiceTypesQuery): Promise<ServiceType[]> {
    return this.types.find({ where: { tenantId }, order: { name: 'ASC' } });
  }
}
