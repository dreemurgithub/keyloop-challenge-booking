import type { DaySchedule } from '../api/client';

type Resource = DaySchedule['serviceBays'][number] & { qualified?: boolean };

const HOURS = Array.from({ length: 24 }, (_, h) => h);
const DAY_MINUTES = 24 * 60;

/** Minutes since local midnight of `date`, clamped to the day. `iso` is in tenant time. */
function minuteOfDay(iso: string, date: string): number {
  const day = iso.slice(0, 10);
  if (day < date) return 0;
  if (day > date) return DAY_MINUTES;
  return Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16));
}

const pct = (minutes: number) => `${(minutes / DAY_MINUTES) * 100}%`;

/** 24-hour timeline: one row per bay / technician, booked time shaded, the rest free. */
export function DayCalendar({ schedule }: { schedule: DaySchedule }) {
  return (
    <div className="day-calendar">
      <div className="cal-row cal-head">
        <div className="cal-label" />
        <div className="cal-track">
          {HOURS.map((h) => (
            <span key={h} className="cal-hour" style={{ left: pct(h * 60) }}>
              {String(h).padStart(2, '0')}
            </span>
          ))}
        </div>
      </div>
      <Group title="Service bays" date={schedule.date} items={schedule.serviceBays} />
      <Group title="Technicians" date={schedule.date} items={schedule.technicians} />
      <div className="cal-legend muted">
        <span><i className="cal-swatch free" /> Free</span>
        <span><i className="cal-swatch busy" /> Booked</span>
        {schedule.technicians.some((t) => !t.qualified) && <span className="unqualified">Not qualified for the service</span>}
      </div>
    </div>
  );
}

function Group({ title, date, items }: { title: string; date: string; items: Resource[] }) {
  return (
    <>
      <div className="cal-group">{title}</div>
      {!items.length && <p className="muted cal-empty">None at this dealership</p>}
      {items.map((r) => (
        <div key={r.id} className={`cal-row${r.qualified === false ? ' unqualified' : ''}`}>
          <div className="cal-label" title={r.name}>
            <strong className="cal-short">{r.shortName}</strong>
            <span className="cal-name">{r.name}</span>
          </div>
          <div className="cal-track">
            {r.busy.map((b) => {
              const start = minuteOfDay(b.startTimeLocal, date);
              const end = minuteOfDay(b.endTimeLocal, date);
              return (
                <div
                  key={b.appointmentId}
                  className="cal-busy"
                  style={{ left: pct(start), width: pct(end - start) }}
                  title={`${r.name}: ${b.startTimeLocal.slice(11, 16)}–${b.endTimeLocal.slice(11, 16)} booked`}
                />
              );
            })}
          </div>
        </div>
      ))}
    </>
  );
}
