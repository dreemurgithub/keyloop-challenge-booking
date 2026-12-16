import { useState } from 'react';
import { api, tenantHeader, unwrap } from '../api/client';
import { Alert } from '../components/Alert';
import { Pagination } from '../components/Pagination';
import { Rows, Section } from '../components/Section';
import { useLoad } from '../hooks/useLoad';
import { useSubmit } from '../hooks/useSubmit';
import { useTenant } from '../tenant-context';

/** Master data: dealerships, service types, bays, technicians, customers and vehicles. */
export function SetupPage() {
  const tenant = useTenant();
  const header = tenantHeader(tenant.id);

  const data = useLoad(async () => {
    const [dealerships, serviceTypes, customers, vehicles] = await Promise.all([
      unwrap(api.GET('/dealerships', { params: header })),
      unwrap(api.GET('/service-types', { params: header })),
      unwrap(api.GET('/customers', { params: header })),
      unwrap(api.GET('/vehicles', { params: { ...header, query: {} } })),
    ]);
    return { dealerships, serviceTypes, customers, vehicles };
  }, [tenant.id]);

  // Service bays and technicians are paginated server-side.
  const [bayPage, setBayPage] = useState(1);
  const bays = useLoad(
    () => unwrap(api.GET('/service-bays', { params: { ...header, query: { page: bayPage } } })),
    [tenant.id, bayPage],
  );
  const [techPage, setTechPage] = useState(1);
  const technicians = useLoad(
    () => unwrap(api.GET('/technicians', { params: { ...header, query: { page: techPage } } })),
    [tenant.id, techPage],
  );

  // ---- form state ----
  const [dealershipName, setDealershipName] = useState('');
  const [dealershipAddress, setDealershipAddress] = useState('');
  const [typeName, setTypeName] = useState('');
  const [typeDuration, setTypeDuration] = useState(60);
  const [bayName, setBayName] = useState('');
  const [bayDealership, setBayDealership] = useState('');
  const [techName, setTechName] = useState('');
  const [techDealership, setTechDealership] = useState('');
  const [techTypes, setTechTypes] = useState<string[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [vehicleCustomer, setVehicleCustomer] = useState('');
  const [vin, setVin] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());

  // ---- mutations (each reloads the lists on success) ----
  const createDealership = useSubmit(async () => {
    await unwrap(api.POST('/dealerships', { params: header, body: { name: dealershipName, address: dealershipAddress || undefined } }));
    setDealershipName('');
    setDealershipAddress('');
    data.reload();
  });
  const createType = useSubmit(async () => {
    await unwrap(api.POST('/service-types', { params: header, body: { name: typeName, durationMinutes: typeDuration } }));
    setTypeName('');
    data.reload();
  });
  const createBay = useSubmit(async () => {
    await unwrap(api.POST('/service-bays', { params: header, body: { name: bayName, dealershipId: bayDealership } }));
    setBayName('');
    bays.reload();
  });
  const createTech = useSubmit(async () => {
    await unwrap(api.POST('/technicians', { params: header, body: { name: techName, dealershipId: techDealership, serviceTypeIds: techTypes } }));
    setTechName('');
    setTechTypes([]);
    technicians.reload();
  });
  const createCustomer = useSubmit(async () => {
    await unwrap(api.POST('/customers', { params: header, body: { fullName: customerName, email: customerEmail, phone: customerPhone || undefined } }));
    setCustomerName('');
    setCustomerEmail('');
    setCustomerPhone('');
    data.reload();
  });
  const createVehicle = useSubmit(async () => {
    await unwrap(api.POST('/vehicles', { params: header, body: { customerId: vehicleCustomer, vin, make, model, year } }));
    setVin('');
    setMake('');
    setModel('');
    data.reload();
  });

  if (data.loading && !data.data) return <p className="muted">Loading…</p>;
  if (!data.data) return <Alert>{data.error}</Alert>;
  const { dealerships, serviceTypes, customers, vehicles } = data.data;
  const dealershipName_ = (id: string) => dealerships.find((d) => d.id === id)?.name ?? '?';
  const typeName_ = (id: string) => serviceTypes.find((s) => s.id === id)?.name ?? '?';
  const customerName_ = (id: string) => customers.find((c) => c.id === id)?.fullName ?? '?';

  const dealershipSelect = (value: string, onChange: (v: string) => void) => (
    <select value={value} onChange={(e) => onChange(e.target.value)} required>
      <option value="">Dealership…</option>
      {dealerships.map((d) => (
        <option key={d.id} value={d.id}>{d.name}</option>
      ))}
    </select>
  );

  return (
    <div className="grid-2">
      <Section
        title="Dealerships"
        list={<Rows items={dealerships.map((d) => <li key={d.id}>{d.name}{d.address && <span className="muted"> · {d.address}</span>}</li>)} />}
        form={
          <>
            <input placeholder="Name" value={dealershipName} onChange={(e) => setDealershipName(e.target.value)} required />
            <input placeholder="Address (optional)" value={dealershipAddress} onChange={(e) => setDealershipAddress(e.target.value)} />
          </>
        }
        onSubmit={() => void createDealership.run()}
        pending={createDealership.pending}
        error={createDealership.error}
      />

      <Section
        title="Service types"
        list={<Rows items={serviceTypes.map((s) => <li key={s.id}>{s.name} <span className="muted">· {s.durationMinutes} min</span></li>)} />}
        form={
          <>
            <input placeholder="Name, e.g. Oil change" value={typeName} onChange={(e) => setTypeName(e.target.value)} required />
            <input type="number" min={5} max={1440} step={5} value={typeDuration} onChange={(e) => setTypeDuration(Number(e.target.value))} title="Duration (minutes)" required />
          </>
        }
        onSubmit={() => void createType.run()}
        pending={createType.pending}
        error={createType.error}
      />

      <Section
        title="Service bays"
        list={
          <>
            <Alert>{bays.error}</Alert>
            <Rows items={(bays.data?.items ?? []).map((b) => <li key={b.id}>{b.name} <span className="muted">· {dealershipName_(b.dealershipId)}</span></li>)} />
            {bays.data && <Pagination page={bays.data.page} limit={bays.data.limit} total={bays.data.total} onChange={setBayPage} />}
          </>
        }
        form={
          <>
            {dealershipSelect(bayDealership, setBayDealership)}
            <input placeholder="Name, e.g. Bay 1" value={bayName} onChange={(e) => setBayName(e.target.value)} required />
          </>
        }
        onSubmit={() => void createBay.run()}
        pending={createBay.pending}
        error={createBay.error}
      />

      <Section
        title="Technicians"
        list={
          <>
            <Alert>{technicians.error}</Alert>
            <Rows
              items={(technicians.data?.items ?? []).map((t) => (
                <li key={t.id}>
                  {t.name} <span className="muted">· {dealershipName_(t.dealershipId)} · {(t.qualifications ?? []).map((q) => typeName_(q.serviceTypeId)).join(', ')}</span>
                </li>
              ))}
            />
            {technicians.data && (
              <Pagination page={technicians.data.page} limit={technicians.data.limit} total={technicians.data.total} onChange={setTechPage} />
            )}
          </>
        }
        form={
          <>
            {dealershipSelect(techDealership, setTechDealership)}
            <input placeholder="Name" value={techName} onChange={(e) => setTechName(e.target.value)} required />
            <fieldset className="checks">
              <legend>Qualified for</legend>
              {serviceTypes.length === 0 && <span className="muted">Add service types first</span>}
              {serviceTypes.map((s) => (
                <label key={s.id} className="check">
                  <input
                    type="checkbox"
                    checked={techTypes.includes(s.id)}
                    onChange={(e) => setTechTypes((prev) => (e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id)))}
                  />
                  {s.name}
                </label>
              ))}
            </fieldset>
          </>
        }
        onSubmit={() => void createTech.run()}
        pending={createTech.pending}
        error={createTech.error}
      />

      <Section
        title="Customers"
        list={<Rows items={customers.map((c) => <li key={c.id}>{c.fullName} <span className="muted">· {c.email}{c.phone && ` · ${c.phone}`}</span></li>)} />}
        form={
          <>
            <input placeholder="Full name" value={customerName} onChange={(e) => setCustomerName(e.target.value)} required />
            <input type="email" placeholder="Email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} required />
            <input placeholder="Phone (optional)" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
          </>
        }
        onSubmit={() => void createCustomer.run()}
        pending={createCustomer.pending}
        error={createCustomer.error}
      />

      <Section
        title="Vehicles"
        list={<Rows items={vehicles.map((v) => <li key={v.id}>{v.year} {v.make} {v.model} <span className="muted">· {v.vin} · {customerName_(v.customerId)}</span></li>)} />}
        form={
          <>
            <select value={vehicleCustomer} onChange={(e) => setVehicleCustomer(e.target.value)} required>
              <option value="">Owner…</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.fullName}</option>
              ))}
            </select>
            <input placeholder="VIN (17 chars)" value={vin} onChange={(e) => setVin(e.target.value)} minLength={17} maxLength={17} required />
            <input placeholder="Make" value={make} onChange={(e) => setMake(e.target.value)} required />
            <input placeholder="Model" value={model} onChange={(e) => setModel(e.target.value)} required />
            <input type="number" min={1900} max={2100} value={year} onChange={(e) => setYear(Number(e.target.value))} required />
          </>
        }
        onSubmit={() => void createVehicle.run()}
        pending={createVehicle.pending}
        error={createVehicle.error}
      />
    </div>
  );
}
