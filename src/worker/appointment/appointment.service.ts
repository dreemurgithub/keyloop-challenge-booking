import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { findInTenantOrFail } from '../../shared/database/find-in-tenant';
import { Appointment } from '../../shared/modules/appointment/appointment.entity';

/** Database operations used by appointment jobs. Every read is scoped to the job's tenant. */
@Injectable()
export class AppointmentService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  findById(tenantId: string, appointmentId: string): Promise<Appointment> {
    return findInTenantOrFail(
      this.dataSource.manager,
      Appointment,
      tenantId,
      appointmentId,
      'Appointment',
    );
  }
}
