import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from '../../customer.entity';

export class ListCustomersQuery extends Query<Customer[]> {
  constructor(public readonly tenantId: string) {
    super();
  }
}

@QueryHandler(ListCustomersQuery)
export class ListCustomersHandler implements IQueryHandler<ListCustomersQuery> {
  constructor(@InjectRepository(Customer) private readonly customers: Repository<Customer>) {}

  execute({ tenantId }: ListCustomersQuery): Promise<Customer[]> {
    return this.customers.find({ where: { tenantId }, order: { fullName: 'ASC' } });
  }
}
