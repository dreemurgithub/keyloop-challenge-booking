import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager, SelectQueryBuilder } from 'typeorm';
import { ServiceBay } from '../../../service-bay/service-bay.entity';
import { ACTIVE_APPOINTMENT_STATUSES } from '../../appointment-status.enum';
import { Appointment } from '../../appointment.entity';
import { TimeWindow } from '../../availability-window';

/** Service bays of a dealership with no active appointment in the window. */
export class FindFreeServiceBaysQuery extends Query<ServiceBay[]> {
  constructor(
    public readonly window: TimeWindow,
    /** Pass a transactional manager to read inside an ongoing unit of work. */
    public readonly manager?: EntityManager,
  ) {
    super();
  }
}

/** Active (confirmed or pending payment) appointments holding `bay` during [:start, :end). */
function bayIsBooked(qb: SelectQueryBuilder<ServiceBay>): string {
  return qb
    .subQuery()
    .select('1')
    .from(Appointment, 'a')
    .where('a.tenantId = bay.tenantId')
    .andWhere('a.serviceBayId = bay.id')
    .andWhere('a.status IN (:...activeStatuses)')
    .andWhere('a.startTime < :end')
    .andWhere('a.endTime > :start')
    .getQuery();
}

@QueryHandler(FindFreeServiceBaysQuery)
export class FindFreeServiceBaysHandler implements IQueryHandler<FindFreeServiceBaysQuery> {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  execute({ window, manager }: FindFreeServiceBaysQuery): Promise<ServiceBay[]> {
    return (manager ?? this.dataSource.manager)
      .createQueryBuilder(ServiceBay, 'bay')
      .where('bay.tenantId = :tenantId')
      .andWhere('bay.dealershipId = :dealershipId')
      .andWhere((qb) => `NOT EXISTS ${bayIsBooked(qb)}`)
      .setParameters({ ...window, activeStatuses: ACTIVE_APPOINTMENT_STATUSES })
      .orderBy('bay.name', 'ASC')
      .getMany();
  }
}
