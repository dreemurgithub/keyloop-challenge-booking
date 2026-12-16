import { useState } from 'react';
import { api, tenantHeader, unwrap } from '../../api/client';
import { Alert } from '../../components/Alert';
import { Rows, Section } from '../../components/Section';
import { useLoad } from '../../hooks/useLoad';
import { useSubmit } from '../../hooks/useSubmit';
import { useTenant } from '../../tenant-context';

export function VehiclesSetup() {
  const tenant = useTenant();
  const header = tenantHeader(tenant.id);
  const customers = useLoad(() => unwrap(api.GET('/customers', { params: header })), [tenant.id]);
  const vehicles = useLoad(() => unwrap(api.GET('/vehicles', { params: { ...header, query: {} } })), [tenant.id]);
  const customerName = (id: string) => customers.data?.find((c) => c.id === id)?.fullName ?? '?';

  const [customerId, setCustomerId] = useState('');
  const [vin, setVin] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());
  const create = useSubmit(async () => {
    await unwrap(api.POST('/vehicles', { params: header, body: { customerId, vin, make, model, year } }));
    setVin('');
    setMake('');
    setModel('');
    vehicles.reload();
  });

  return (
    <Section
      title="Vehicles"
      list={
        <>
          <Alert>{vehicles.error ?? customers.error}</Alert>
          <Rows items={(vehicles.data ?? []).map((v) => <li key={v.id}>{v.year} {v.make} {v.model} <span className="muted">· {v.vin} · {customerName(v.customerId)}</span></li>)} />
        </>
      }
      form={
        <>
          <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
            <option value="">Owner…</option>
            {(customers.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>{c.fullName}</option>
            ))}
          </select>
          <input placeholder="VIN (17 chars)" value={vin} onChange={(e) => setVin(e.target.value)} minLength={17} maxLength={17} required />
          <input placeholder="Make" value={make} onChange={(e) => setMake(e.target.value)} required />
          <input placeholder="Model" value={model} onChange={(e) => setModel(e.target.value)} required />
          <input type="number" min={1900} max={2100} value={year} onChange={(e) => setYear(Number(e.target.value))} required />
        </>
      }
      onSubmit={() => void create.run()}
      pending={create.pending}
      error={create.error}
    />
  );
}
