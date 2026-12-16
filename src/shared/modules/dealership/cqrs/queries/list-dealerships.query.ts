import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Dealership } from '../../dealership.entity';

export class ListDealershipsQuery extends Query<Dealership[]> {
  constructor(public readonly tenantId: string) {
    super();
  }
}

@QueryHandler(ListDealershipsQuery)
export class ListDealershipsHandler implements IQueryHandler<ListDealershipsQuery> {
  constructor(@InjectRepository(Dealership) private readonly dealerships: Repository<Dealership>) {}

  execute({ tenantId }: ListDealershipsQuery): Promise<Dealership[]> {
    return this.dealerships.find({ where: { tenantId }, order: { name: 'ASC' } });
  }
}
