import { useState } from 'react';
import { api, tenantHeader, unwrap } from '../../api/client';
import { Alert } from '../../components/Alert';
import { Rows, Section } from '../../components/Section';
import { useLoad } from '../../hooks/useLoad';
import { useSubmit } from '../../hooks/useSubmit';
import { useTenant } from '../../tenant-context';

export function DealershipsSetup() {
  const tenant = useTenant();
  const header = tenantHeader(tenant.id);
  const dealerships = useLoad(() => unwrap(api.GET('/dealerships', { params: header })), [tenant.id]);

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const create = useSubmit(async () => {
    await unwrap(api.POST('/dealerships', { params: header, body: { name, address: address || undefined } }));
    setName('');
    setAddress('');
    dealerships.reload();
  });

  return (
    <Section
      title="Dealerships"
      list={
        <>
          <Alert>{dealerships.error}</Alert>
          <Rows items={(dealerships.data ?? []).map((d) => <li key={d.id}>{d.name}{d.address && <span className="muted"> · {d.address}</span>}</li>)} />
        </>
      }
      form={
        <>
          <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <input placeholder="Address (optional)" value={address} onChange={(e) => setAddress(e.target.value)} />
        </>
      }
      onSubmit={() => void create.run()}
      pending={create.pending}
      error={create.error}
    />
  );
}
