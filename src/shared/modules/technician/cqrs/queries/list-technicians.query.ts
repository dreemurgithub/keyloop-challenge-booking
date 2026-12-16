import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Technician } from '../../technician.entity';

export class ListTechniciansQuery extends Query<Technician[]> {
  constructor(
    public readonly tenantId: string,
    public readonly dealershipId?: string,
  ) {
    super();
  }
}

@QueryHandler(ListTechniciansQuery)
export class ListTechniciansHandler implements IQueryHandler<ListTechniciansQuery> {
  constructor(@InjectRepository(Technician) private readonly technicians: Repository<Technician>) {}

  execute({ tenantId, dealershipId }: ListTechniciansQuery): Promise<Technician[]> {
    return this.technicians.find({
      where: { tenantId, ...(dealershipId && { dealershipId }) },
      relations: { qualifications: true },
      order: { name: 'ASC' },
    });
  }
}
