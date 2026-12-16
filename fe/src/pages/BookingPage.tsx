import { FormEvent, useState } from 'react';
import { api, Appointment, Availability, tenantHeader, unwrap } from '../api/client';
import { Alert } from '../components/Alert';
import { defaultStartInput, formatLocal } from '../format';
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
  const [startTime, setStartTime] = useState(defaultStartInput);
  const [notes, setNotes] = useState('');
  const [availability, setAvailability] = useState<Availability>();
  const [booked, setBooked] = useState<Appointment>();

  const check = useSubmit(async () => {
    setBooked(undefined);
    setAvailability(
      await unwrap(
        api.GET('/appointments/availability', {
          params: { ...tenantHeader(tenant.id), query: { dealershipId, serviceTypeId, startTime } },
        }),
      ),
    );
  });

  const book = useSubmit(async () => {
    const appointment = await unwrap(
      api.POST('/appointments', {
        ...params,
        // datetime-local has no offset, so the API reads it in the tenant timezone.
        body: { dealershipId, serviceTypeId, customerId, vehicleId, startTime, notes: notes || undefined },
      }),
    );
    setBooked(appointment);
    setAvailability(undefined);
  });

  if (lookups.loading) return <p className="muted">Loading…</p>;
  if (lookups.error || !lookups.data) return <Alert>{lookups.error}</Alert>;
  const { dealerships, serviceTypes, customers, vehicles } = lookups.data;
  const customerVehicles = vehicles.filter((v) => v.customerId === customerId);
  const serviceType = serviceTypes.find((s) => s.id === serviceTypeId);
  const canCheck = dealershipId && serviceTypeId && startTime;
  const canBook = canCheck && customerId && vehicleId;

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
    <div className="grid-2">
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
          Start ({tenant.timezone})
          <input type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
        </label>
        <label>
          Notes
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
        </label>
        <div className="row">
          <button type="button" className="secondary" disabled={!canCheck || check.pending} onClick={() => void check.run()}>
            Check availability
          </button>
          <button disabled={!canBook || book.pending}>Book</button>
        </div>
        <Alert>{check.error ?? book.error}</Alert>
      </form>

      <div>
        {availability && (
          <div className="card">
            <h2>{availability.available ? 'Available' : 'Not available'}</h2>
            <p className="muted">
              {formatLocal(availability.startTimeLocal)} → {formatLocal(availability.endTimeLocal)} ({serviceType?.durationMinutes} min)
            </p>
            <h3>Free service bays</h3>
            <ResourceList items={availability.serviceBays} empty="None free for the whole duration" />
            <h3>Free qualified technicians</h3>
            <ResourceList items={availability.technicians} empty="None free and qualified" />
          </div>
        )}
        {booked && (
          <div className="card">
            <Alert kind="success">Appointment confirmed</Alert>
            <AppointmentSummary appointment={booked} />
          </div>
        )}
      </div>
    </div>
  );
}

function ResourceList({ items, empty }: { items: { id: string; name: string }[]; empty: string }) {
  if (!items.length) return <p className="muted">{empty}</p>;
  return (
    <ul>
      {items.map((i) => (
        <li key={i.id}>{i.name}</li>
      ))}
    </ul>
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
