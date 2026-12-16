import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { JobsOptions, Queue } from 'bullmq';
import { APPOINTMENT_QUEUE, AppointmentJobData, AppointmentJobName } from './appointment.queue';

/** Adds jobs to the appointment queue. */
@Injectable()
export class AppointmentProducer {
  constructor(
    @InjectQueue(APPOINTMENT_QUEUE)
    private readonly queue: Queue<AppointmentJobData, unknown, AppointmentJobName>,
  ) {}

  /**
   * Enqueues `name` for one appointment. The job id is `<name>:<tenantId>:<appointmentId>`,
   * so the same task isn't queued twice for an appointment while an earlier one is still kept.
   */
  async enqueue(
    name: AppointmentJobName,
    data: AppointmentJobData,
    options?: JobsOptions,
  ): Promise<void> {
    await this.queue.add(name, data, {
      jobId: `${name}:${data.tenantId}:${data.appointmentId}`,
      ...options,
    });
  }
}
