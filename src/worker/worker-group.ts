/** Names of the worker groups. Each one has an entry file src/worker/main/<group>.main.ts. */
export const WorkerGroup = {
  Appointment: 'appointment',
  Payment: 'payment',
} as const;

export type WorkerGroup = (typeof WorkerGroup)[keyof typeof WorkerGroup];

/** Kafka consumer group of a worker group: every process of the group shares it. */
export const kafkaGroupId = (group: WorkerGroup) => `worker-${group}`;
