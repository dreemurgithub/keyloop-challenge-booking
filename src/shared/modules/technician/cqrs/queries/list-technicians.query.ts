import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Page, toPage } from '../../../../pagination/paginated';
import { PageRequest, toSkipTake } from '../../../../pagination/pagination.dto';
import { Technician } from '../../technician.entity';

export class ListTechniciansQuery extends Query<Page<Technician>> {
  constructor(
    public readonly tenantId: string,
    public readonly pageRequest: PageRequest,
    public readonly dealershipId?: string,
  ) {
    super();
  }
}

@QueryHandler(ListTechniciansQuery)
export class ListTechniciansHandler implements IQueryHandler<ListTechniciansQuery> {
  constructor(@InjectRepository(Technician) private readonly technicians: Repository<Technician>) {}

  async execute({ tenantId, pageRequest, dealershipId }: ListTechniciansQuery): Promise<Page<Technician>> {
    const result = await this.technicians.findAndCount({
      where: { tenantId, ...(dealershipId && { dealershipId }) },
      relations: { qualifications: true },
      order: { name: 'ASC', id: 'ASC' },
      ...toSkipTake(pageRequest),
    });
    return toPage(result, pageRequest);
  }
}
