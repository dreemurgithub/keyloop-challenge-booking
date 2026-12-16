export const APPOINTMENT_QUEUE = 'appointment';

/** How many appointment jobs one worker process runs at the same time. */
export const APPOINTMENT_CONCURRENCY = 5;

/**
 * Job names on the appointment queue. Each name needs a handler in AppointmentProcessor.
 * Empty for now: no tasks yet. Add entries like `SendReminder: 'send-reminder'`.
 */
export const AppointmentJobName = {} as const satisfies Record<string, string>;
export type AppointmentJobName = (typeof AppointmentJobName)[keyof typeof AppointmentJobName];

/** Payload of every appointment job. Jobs carry ids only and reload state when they run. */
export interface AppointmentJobData {
  tenantId: string;
  appointmentId: string;
}
