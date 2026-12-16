/** Names of the worker groups. Each one has an entry file src/worker/main/<group>.main.ts. */
export const WorkerGroup = {
  Appointment: 'appointment',
  /** Reserved for a queue we haven't defined yet. */
  Reserved: 'reserved',
} as const;

export type WorkerGroup = (typeof WorkerGroup)[keyof typeof WorkerGroup];
