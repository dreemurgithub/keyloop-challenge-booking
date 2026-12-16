import { useState } from 'react';
import { api, tenantHeader, unwrap } from '../api/client';
import { Alert } from '../components/Alert';
import { Pagination } from '../components/Pagination';
import { PaymentPanel } from '../components/PaymentPanel';
import { formatLocal } from '../format';
import { useLoad } from '../hooks/useLoad';
import { usePageParam, useSearchParam } from '../hooks/useSearchParam';
import { useSubmit } from '../hooks/useSubmit';
import { useTenant } from '../tenant-context';

export function AppointmentsPage() {
  const tenant = useTenant();
  const header = tenantHeader(tenant.id);
  // Filter and page live in the URL: /appointments?dealershipId=…&page=2
  const [dealershipId, setDealershipId] = useSearchParam('dealershipId');
  const [page, setPage] = usePageParam();

  const dealerships = useLoad(() => unwrap(api.GET('/dealerships', { params: header })), [tenant.id]);

  // Each appointment comes with its related records, so no lookup lists are needed.
  const appointments = useLoad(
    () =>
      unwrap(
        api.GET('/appointments', {
          params: { ...header, query: { page, ...(dealershipId && { dealershipId }) } },
        }),
      ),
    [tenant.id, dealershipId, page],
  );

  // The appointment whose payment panel is open.
  const [payingId, setPayingId] = useState<string>();

  const cancel = useSubmit(async (id: string) => {
    await unwrap(api.POST('/appointments/{id}/cancel', { params: { ...header, path: { id } } }));
    appointments.reload();
  });

  const result = appointments.data;
  return (
    <div className="card">
      <div className="row space-between">
        <h2>Appointments</h2>
        <select
          value={dealershipId}
          onChange={(e) => setDealershipId(e.target.value, ['page'])}
        >
          <option value="">All dealerships</option>
          {dealerships.data?.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </div>
      <Alert>{appointments.error ?? dealerships.error ?? cancel.error}</Alert>
      {payingId && (
        <div>
          <div className="row space-between">
            <span className="muted">Appointment {payingId.slice(0, 8)}</span>
            <button className="link" onClick={() => setPayingId(undefined)}>Close</button>
          </div>
          <PaymentPanel
            key={payingId}
            appointmentId={payingId}
            // The appointment worker updates the appointment from the Kafka Payment topic just after
            // the payment changes, so give it a moment before reloading the list.
            onClosed={() => setTimeout(appointments.reload, 1000)}
          />
        </div>
      )}
      {result && (
        result.total === 0 ? (
          <p className="muted">No appointments yet.</p>
        ) : (
          <>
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
                {result.items.map((a) => {
                  const vehicle = a.vehicle;
                  return (
                    <tr key={a.id} className={a.status === 'CANCELLED' ? 'cancelled' : ''}>
                      <td>{formatLocal(a.startTimeLocal)} → {a.endTimeLocal.slice(11, 16)}</td>
                      <td>{a.serviceType?.name}</td>
                      <td>
                        {a.customer?.fullName}
                        <div className="muted">{vehicle && `${vehicle.make} ${vehicle.model}`}</div>
                      </td>
                      <td>{a.dealership?.name}</td>
                      <td>{a.serviceBay?.name}</td>
                      <td>{a.technician?.name}</td>
                      <td>
                        <span className={`badge badge-${a.status.toLowerCase()}`}>{a.status.replace('_', ' ')}</span>
                      </td>
                      <td>
                        <div className="row">
                          {a.status === 'PENDING_PAYMENT' && (
                            <button className="secondary" onClick={() => setPayingId(a.id)}>
                              Pay
                            </button>
                          )}
                          {a.status !== 'CANCELLED' && (
                            <button className="link" disabled={cancel.pending} onClick={() => void cancel.run(a.id)}>
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <Pagination page={result.page} limit={result.limit} total={result.total} onChange={setPage} />
          </>
        )
      )}
    </div>
  );
}
