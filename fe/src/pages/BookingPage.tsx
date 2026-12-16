import { FormEvent, useState } from 'react';
import { api, Appointment, tenantHeader, unwrap } from '../api/client';
import { Alert } from '../components/Alert';
import { DayCalendar } from '../components/DayCalendar';
import { PaymentPanel } from '../components/PaymentPanel';
import { defaultDateInput, formatLocal } from '../format';
import { useLoad } from '../hooks/useLoad';
import { useSubmit } from '../hooks/useSubmit';
import { useTenant } from '../tenant-context';

export function BookingPage() {
  const tenant = useTenant();
  const params = { params: tenantHeader(tenant.id) };

  const lookups = useLoad(
    async () => {
      const [dealerships, serviceTypes, customers, vehicles] = await Promise.all([
        unwrap(api.GET('/dealerships', params)),
        unwrap(api.GET('/service-types', params)),
        unwrap(api.GET('/customers', params)),
        unwrap(api.GET('/vehicles', params)),
      ]);
      return { dealerships, serviceTypes, customers, vehicles };
    },
    [tenant.id],
  );

  const [dealershipId, setDealershipId] = useState('');
  const [serviceTypeId, setServiceTypeId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [date, setDate] = useState(defaultDateInput);
  // Temporary: the time will be picked from the calendar later.
  const [time, setTime] = useState('09:00');
  const [notes, setNotes] = useState('');
  const [booked, setBooked] = useState<Appointment>();
  const startTime = date && time ? `${date}T${time}` : '';

  // Every bay and technician of the dealership with their booked time on the chosen day.
  const schedule = useLoad(
    async () =>
      dealershipId && date
        ? unwrap(
            api.GET('/appointments/schedule', {
              params: {
                ...tenantHeader(tenant.id),
                query: { dealershipId, date, serviceTypeId: serviceTypeId || undefined },
              },
            }),
          )
        : undefined,
    [tenant.id, dealershipId, date, serviceTypeId],
  );

  const book = useSubmit(async () => {
    const appointment = await unwrap(
      api.POST('/appointments', {
        ...params,
        // startTime has no offset, so the API reads it in the tenant timezone.
        body: { dealershipId, serviceTypeId, customerId, vehicleId, startTime, notes: notes || undefined },
      }),
    );
    setBooked(appointment);
    schedule.reload();
  });

  if (lookups.loading) return <p className="muted">Loading…</p>;
  if (lookups.error || !lookups.data) return <Alert>{lookups.error}</Alert>;
  const { dealerships, serviceTypes, customers, vehicles } = lookups.data;
  const customerVehicles = vehicles.filter((v) => v.customerId === customerId);
  const canBook = dealershipId && serviceTypeId && startTime && customerId && vehicleId;

  if (!dealerships.length || !serviceTypes.length || !customers.length) {
    return (
      <Alert kind="info">
        Add at least one dealership, service type and customer (with a vehicle) on the Setup tab first.
      </Alert>
    );
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void book.run();
  }

  return (
    <div className="booking">
      <form className="card form" onSubmit={onSubmit}>
        <h2>Request an appointment</h2>
        <label>
          Dealership
          <select value={dealershipId} onChange={(e) => setDealershipId(e.target.value)} required>
            <option value="">— choose —</option>
            {dealerships.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </label>
        <label>
          Service
          <select value={serviceTypeId} onChange={(e) => setServiceTypeId(e.target.value)} required>
            <option value="">— choose —</option>
            {serviceTypes.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.durationMinutes} min)</option>
            ))}
          </select>
        </label>
        <label>
          Customer
          <select
            value={customerId}
            onChange={(e) => {
              setCustomerId(e.target.value);
              setVehicleId('');
            }}
            required
          >
            <option value="">— choose —</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>{c.fullName} · {c.email}</option>
            ))}
          </select>
        </label>
        <label>
          Vehicle
          <select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} required disabled={!customerId}>
            <option value="">{customerId && !customerVehicles.length ? 'No vehicles for this customer' : '— choose —'}</option>
            {customerVehicles.map((v) => (
              <option key={v.id} value={v.id}>{v.year} {v.make} {v.model} · {v.vin}</option>
            ))}
          </select>
        </label>
        <label>
          Day ({tenant.timezone})
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </label>
        <label>
          Time
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
        </label>
        <label>
          Notes
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
        </label>
        <div className="row">
          <button disabled={!canBook || book.pending}>Book</button>
        </div>
        <Alert>{book.error}</Alert>
      </form>

      <div>
        <div className="card">
          <h2>Availability{date && ` · ${date}`}</h2>
          {!dealershipId || !date ? (
            <p className="muted">Choose a dealership and a day to see free bays and technicians.</p>
          ) : schedule.error ? (
            <Alert>{schedule.error}</Alert>
          ) : schedule.data ? (
            <DayCalendar schedule={schedule.data} />
          ) : (
            <p className="muted">Loading…</p>
          )}
        </div>
        {booked && (
          <div className="card">
            <Alert kind="info">Appointment reserved. Pay to confirm it.</Alert>
            <AppointmentSummary appointment={booked} />
            {/* A rejected payment cancels the appointment and frees its slot. */}
            <PaymentPanel
              key={booked.id}
              appointmentId={booked.id}
              onClosed={(status) => status === 'reject' && schedule.reload()}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function AppointmentSummary({ appointment }: { appointment: Appointment }) {
  const tenant = useTenant();
  const details = useLoad(
    () =>
      unwrap(
        api.GET('/appointments/{id}', {
          params: { ...tenantHeader(tenant.id), path: { id: appointment.id } },
        }),
      ),
    [appointment.id],
  );
  const a = details.data;
  return (
    <dl className="summary">
      <dt>When</dt>
      <dd>{formatLocal(appointment.startTimeLocal)} → {formatLocal(appointment.endTimeLocal)}</dd>
      <dt>Service bay</dt>
      <dd>{a?.serviceBay?.name ?? '…'}</dd>
      <dt>Technician</dt>
      <dd>{a?.technician?.name ?? '…'}</dd>
      <dt>Customer</dt>
      <dd>{a?.customer?.fullName ?? '…'}</dd>
      <dt>Vehicle</dt>
      <dd>{a?.vehicle ? `${a.vehicle.make} ${a.vehicle.model} · ${a.vehicle.vin}` : '…'}</dd>
    </dl>
  );
}
