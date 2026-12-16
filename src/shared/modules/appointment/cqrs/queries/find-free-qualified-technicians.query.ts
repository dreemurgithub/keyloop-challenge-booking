import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager, SelectQueryBuilder } from 'typeorm';
import { TechnicianQualification } from '../../../technician/technician-qualification.entity';
import { Technician } from '../../../technician/technician.entity';
import { ACTIVE_APPOINTMENT_STATUSES } from '../../appointment-status.enum';
import { Appointment } from '../../appointment.entity';
import { TimeWindow } from '../../availability-window';

/**
 * Technicians of a dealership qualified for the service type and with no
 * confirmed appointment in the window.
 */
export class FindFreeQualifiedTechniciansQuery extends Query<Technician[]> {
  constructor(
    public readonly window: TimeWindow,
    public readonly serviceTypeId: string,
    /** Pass a transactional manager to read inside an ongoing unit of work. */
    public readonly manager?: EntityManager,
  ) {
    super();
  }
}

/** Qualifications of `tech` for :serviceTypeId. */
function techIsQualified(qb: SelectQueryBuilder<Technician>): string {
  return qb
    .subQuery()
    .select('1')
    .from(TechnicianQualification, 'q')
    .where('q.tenantId = tech.tenantId')
    .andWhere('q.technicianId = tech.id')
    .andWhere('q.serviceTypeId = :serviceTypeId')
    .getQuery();
}

/** Active (confirmed or pending payment) appointments holding `tech` during [:start, :end). */
function techIsBooked(qb: SelectQueryBuilder<Technician>): string {
  return qb
    .subQuery()
    .select('1')
    .from(Appointment, 'a')
    .where('a.tenantId = tech.tenantId')
    .andWhere('a.technicianId = tech.id')
    .andWhere('a.status IN (:...activeStatuses)')
    .andWhere('a.startTime < :end')
    .andWhere('a.endTime > :start')
    .getQuery();
}

@QueryHandler(FindFreeQualifiedTechniciansQuery)
export class FindFreeQualifiedTechniciansHandler
  implements IQueryHandler<FindFreeQualifiedTechniciansQuery>
{
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  execute({
    window,
    serviceTypeId,
    manager,
  }: FindFreeQualifiedTechniciansQuery): Promise<Technician[]> {
    return (manager ?? this.dataSource.manager)
      .createQueryBuilder(Technician, 'tech')
      .where('tech.tenantId = :tenantId')
      .andWhere('tech.dealershipId = :dealershipId')
      .andWhere((qb) => `EXISTS ${techIsQualified(qb)}`)
      .andWhere((qb) => `NOT EXISTS ${techIsBooked(qb)}`)
      .setParameters({ ...window, serviceTypeId, activeStatuses: ACTIVE_APPOINTMENT_STATUSES })
      .orderBy('tech.name', 'ASC')
      .getMany();
  }
}
