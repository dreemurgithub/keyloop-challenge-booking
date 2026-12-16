/**
 * The half-open interval [start, end) a booking would occupy. An existing
 * appointment overlaps it when existing.start < end AND existing.end > start,
 * so back-to-back bookings are allowed.
 */
export interface TimeWindow {
  tenantId: string;
  dealershipId: string;
  start: Date;
  end: Date;
}
