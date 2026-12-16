import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job, UnrecoverableError } from 'bullmq';
import {
  APPOINTMENT_CONCURRENCY,
  APPOINTMENT_QUEUE,
  AppointmentJobData,
  AppointmentJobName,
} from './appointment.queue';
import { AppointmentService } from './appointment.service';

type JobHandler = (job: Job<AppointmentJobData>) => Promise<unknown>;

/** Runs appointment jobs: picks the handler by job name. */
@Processor(APPOINTMENT_QUEUE, { concurrency: APPOINTMENT_CONCURRENCY })
export class AppointmentProcessor extends WorkerHost {
  private readonly logger = new Logger(AppointmentProcessor.name);

  /** One entry per AppointmentJobName. Empty for now: no tasks yet. */
  private readonly handlers: Record<AppointmentJobName, JobHandler> = {};

  /** Handlers read and write through this, always with the job's tenantId. */
  constructor(private readonly appointments: AppointmentService) {
    super();
  }

  async process(job: Job<AppointmentJobData>): Promise<unknown> {
    // The worker sees any name in Redis, so look it up as a plain string.
    const handler = (this.handlers as Record<string, JobHandler | undefined>)[job.name];
    if (!handler) {
      // Retrying won't help: fail at once instead of using up the attempts.
      throw new UnrecoverableError(`No handler for appointment job "${job.name}"`);
    }
    this.logger.debug(
      `Running ${job.name} (job ${job.id}) for appointment ${job.data.appointmentId}, tenant ${job.data.tenantId}`,
    );
    return handler(job);
  }
}
