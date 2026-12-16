import createClient from 'openapi-fetch';
import type { components, paths } from './schema';

export type Schemas = components['schemas'];
export type Tenant = Schemas['Tenant'];
export type Dealership = Schemas['Dealership'];
export type ServiceType = Schemas['ServiceType'];
export type ServiceBay = Schemas['ServiceBay'];
export type Technician = Schemas['Technician'];
export type Customer = Schemas['Customer'];
export type Vehicle = Schemas['Vehicle'];
export type Appointment = Schemas['AppointmentView'];
export type Availability = Schemas['AvailabilityResult'];
export type DaySchedule = Schemas['DayScheduleResult'];
export type Payment = Schemas['Payment'];
export type PaymentStatus = Payment['status'];

export const api = createClient<paths>({ baseUrl: import.meta.env.VITE_API_URL ?? '/api' });

/** Header params every tenant-scoped call needs. */
export const tenantHeader = (tenantId: string) => ({ header: { 'x-tenant-id': tenantId } });

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

/** Returns `data`, or throws an ApiError carrying Nest's error message. */
export async function unwrap<T>(
  call: Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T> {
  const { data, error, response } = await call;
  if (!response.ok) {
    const message = (error as { message?: string | string[] } | undefined)?.message;
    throw new ApiError(
      Array.isArray(message) ? message.join(', ') : (message ?? response.statusText),
      response.status,
    );
  }
  return data as T;
}
