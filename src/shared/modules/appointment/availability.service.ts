import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { ServiceBay } from '../service-bay/service-bay.entity';
import { TechnicianQualification } from '../technician/technician-qualification.entity';
import { Technician } from '../technician/technician.entity';
import { AppointmentStatus } from './appointment-status.enum';

export interface TimeWindow {
  tenantId: string;
  dealershipId: string;
  start: Date;
  end: Date;
}

/**
 * A resource is free when it has no confirmed appointment overlapping
 * [start, end). Two intervals overlap when existing.start < end AND
 * existing.end > start, so back-to-back bookings are allowed.
 */
function noOverlappingAppointment(resourceColumn: string, resourceAlias: string): string {
  return `NOT EXISTS (
    SELECT 1 FROM appointments a
    WHERE a.tenantId = ${resourceAlias}.tenantId
      AND a.${resourceColumn} = ${resourceAlias}.id
      AND a.status = :confirmed
      AND a.deletedAt IS NULL
      AND a.startTime < :end
      AND a.endTime > :start
  )`;
}

@Injectable()
export class AvailabilityService {
  findFreeServiceBays(manager: EntityManager, window: TimeWindow): Promise<ServiceBay[]> {
    return manager
      .createQueryBuilder(ServiceBay, 'bay')
      .where('bay.tenantId = :tenantId AND bay.dealershipId = :dealershipId')
      .andWhere(noOverlappingAppointment('serviceBayId', 'bay'))
      .setParameters({ ...window, confirmed: AppointmentStatus.CONFIRMED })
      .orderBy('bay.name', 'ASC')
      .getMany();
  }

  findFreeQualifiedTechnicians(
    manager: EntityManager,
    window: TimeWindow,
    serviceTypeId: string,
  ): Promise<Technician[]> {
    return manager
      .createQueryBuilder(Technician, 'tech')
      .innerJoin(
        TechnicianQualification,
        'q',
        `q.technicianId = tech.id AND q.tenantId = tech.tenantId
         AND q.serviceTypeId = :serviceTypeId AND q.deletedAt IS NULL`,
      )
      .where('tech.tenantId = :tenantId AND tech.dealershipId = :dealershipId')
      .andWhere(noOverlappingAppointment('technicianId', 'tech'))
      .setParameters({ ...window, serviceTypeId, confirmed: AppointmentStatus.CONFIRMED })
      .orderBy('tech.name', 'ASC')
      .getMany();
  }
}
