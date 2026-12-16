import { BadRequestException } from '@nestjs/common';
import { DateTime, IANAZone } from 'luxon';

export function isValidTimezone(zone: string): boolean {
  return IANAZone.isValidZone(zone);
}

/**
 * Parses an ISO-8601 timestamp. A value with an explicit offset (or `Z`) is
 * taken as-is; a value without one is local wall-clock time in `timezone`.
 */
export function parseInTimezone(value: string, timezone: string): Date {
  const parsed = DateTime.fromISO(value, { zone: timezone });
  if (!parsed.isValid) {
    throw new BadRequestException(`Invalid ISO-8601 date-time: ${value}`);
  }
  return parsed.toJSDate();
}

export function toLocalIso(date: Date, timezone: string): string {
  return DateTime.fromJSDate(date).setZone(timezone).toISO({ suppressMilliseconds: true })!;
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

/** [start, end) in UTC of a calendar day ("YYYY-MM-DD") in `timezone`. */
export function localDayBounds(date: string, timezone: string): { start: Date; end: Date } {
  const day = DateTime.fromISO(date, { zone: timezone });
  if (!day.isValid) {
    throw new BadRequestException(`Invalid date: ${date}`);
  }
  const start = day.startOf('day');
  return { start: start.toJSDate(), end: start.plus({ days: 1 }).toJSDate() };
}
