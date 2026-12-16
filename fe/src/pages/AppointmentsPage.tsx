import { useState } from 'react';
import { api, tenantHeader, unwrap } from '../api/client';
import { Alert } from '../components/Alert';
import { formatLocal } from '../format';
import { useLoad } from '../hooks/useLoad';
import { useSubmit } from '../hooks/useSubmit';
import { useTenant } from '../tenant-context';

export function AppointmentsPage() {
  const tenant = useTenant();
  const header = tenantHeader(tenant.id);
  const [dealershipId, setDealershipId] = useState('');

  const lookups = useLoad(async () => {
    const [dealerships, serviceTypes, technicians, bays, customers, vehicles] = await Promise.all([
      unwrap(api.GET('/dealerships', { params: header })),
      unwrap(api.GET('/service-types', { params: header })),
      unwrap(api.GET('/technicians', { params: { ...header, query: {} } })),
      unwrap(api.GET('/service-bays', { params: { ...header, query: {} } })),
      unwrap(api.GET('/customers', { params: header })),
      unwrap(api.GET('/vehicles', { params: { ...header, query: {} } })),
    ]);
    const byId = <T extends { id: string }>(rows: T[]) => new Map(rows.map((r) => [r.id, r]));
    return {
      dealerships,
      dealership: byId(dealerships),
      serviceType: byId(serviceTypes),
      technician: byId(technicians),
      bay: byId(bays),
      customer: byId(customers),
      vehicle: byId(vehicles),
    };
  }, [tenant.id]);

  const appointments = useLoad(
    () =>
      unwrap(
        api.GET('/appointments', {
          params: { ...header, query: dealershipId ? { dealershipId } : {} },
        }),
      ),
    [tenant.id, dealershipId],
  );

  const cancel = useSubmit(async (id: string) => {
    await unwrap(api.POST('/appointments/{id}/cancel', { params: { ...header, path: { id } } }));
    appointments.reload();
  });

  const l = lookups.data;
  return (
    <div className="card">
      <div className="row space-between">
        <h2>Appointments</h2>
        <select value={dealershipId} onChange={(e) => setDealershipId(e.target.value)}>
          <option value="">All dealerships</option>
          {l?.dealerships.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </div>
      <Alert>{appointments.error ?? lookups.error ?? cancel.error}</Alert>
      {appointments.data && l && (
        appointments.data.length === 0 ? (
          <p className="muted">No appointments yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>When ({tenant.timezone})</th>
                <th>Service</th>
                <th>Customer / vehicle</th>
                <th>Dealership</th>
                <th>Bay</th>
                <th>Technician</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {appointments.data.map((a) => {
                const vehicle = l.vehicle.get(a.vehicleId);
                return (
                  <tr key={a.id} className={a.status === 'CANCELLED' ? 'cancelled' : ''}>
                    <td>{formatLocal(a.startTimeLocal)} → {a.endTimeLocal.slice(11, 16)}</td>
                    <td>{l.serviceType.get(a.serviceTypeId)?.name}</td>
                    <td>
                      {l.customer.get(a.customerId)?.fullName}
                      <div className="muted">{vehicle && `${vehicle.make} ${vehicle.model}`}</div>
                    </td>
                    <td>{l.dealership.get(a.dealershipId)?.name}</td>
                    <td>{l.bay.get(a.serviceBayId)?.name}</td>
                    <td>{l.technician.get(a.technicianId)?.name}</td>
                    <td><span className={`badge badge-${a.status.toLowerCase()}`}>{a.status}</span></td>
                    <td>
                      {a.status === 'CONFIRMED' && (
                        <button className="link" disabled={cancel.pending} onClick={() => void cancel.run(a.id)}>
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )
      )}
    </div>
  );
}
