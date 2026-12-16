import { useState } from 'react';
import { api, tenantHeader, unwrap } from '../../api/client';
import { Alert } from '../../components/Alert';
import { Rows, Section } from '../../components/Section';
import { useLoad } from '../../hooks/useLoad';
import { useSubmit } from '../../hooks/useSubmit';
import { useTenant } from '../../tenant-context';

export function ServiceTypesSetup() {
  const tenant = useTenant();
  const header = tenantHeader(tenant.id);
  const serviceTypes = useLoad(() => unwrap(api.GET('/service-types', { params: header })), [tenant.id]);

  const [name, setName] = useState('');
  const [duration, setDuration] = useState(60);
  const create = useSubmit(async () => {
    await unwrap(api.POST('/service-types', { params: header, body: { name, durationMinutes: duration } }));
    setName('');
    serviceTypes.reload();
  });

  return (
    <Section
      title="Service types"
      list={
        <>
          <Alert>{serviceTypes.error}</Alert>
          <Rows items={(serviceTypes.data ?? []).map((s) => <li key={s.id}>{s.name} <span className="muted">· {s.durationMinutes} min</span></li>)} />
        </>
      }
      form={
        <>
          <input placeholder="Name, e.g. Oil change" value={name} onChange={(e) => setName(e.target.value)} required />
          <input type="number" min={5} max={1440} step={5} value={duration} onChange={(e) => setDuration(Number(e.target.value))} title="Duration (minutes)" required />
        </>
      }
      onSubmit={() => void create.run()}
      pending={create.pending}
      error={create.error}
    />
  );
}
