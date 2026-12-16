import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tenant } from '../../tenant.entity';

export class ListTenantsQuery extends Query<Tenant[]> {}

@QueryHandler(ListTenantsQuery)
export class ListTenantsHandler implements IQueryHandler<ListTenantsQuery> {
  constructor(@InjectRepository(Tenant) private readonly tenants: Repository<Tenant>) {}

  execute(): Promise<Tenant[]> {
    return this.tenants.find({ order: { companyName: 'ASC' } });
  }
}
