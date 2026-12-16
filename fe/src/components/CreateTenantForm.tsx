import { FormEvent, useState } from 'react';
import { api, unwrap } from '../api/client';
import { CREATE_DISABLED, CREATE_DISABLED_TITLE } from '../demo';
import { useSubmit } from '../hooks/useSubmit';
import { useTenants } from '../tenant-context';
import { Alert } from './Alert';

const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const supported: string[] = Intl.supportedValuesOf?.('timeZone') ?? [];
const zones = supported.includes(browserZone) ? supported : [browserZone, ...supported];

export function CreateTenantForm({ onDone }: { onDone?: () => void }) {
  const { refresh, select } = useTenants();
  const [companyName, setCompanyName] = useState('');
  const [timezone, setTimezone] = useState(browserZone);

  const submit = useSubmit(async () => {
    const tenant = await unwrap(api.POST('/tenants', { body: { companyName, timezone } }));
    await refresh();
    select(tenant.id);
    setCompanyName('');
    onDone?.();
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void submit.run();
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <label>
        Company name
        <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} required />
      </label>
      <label>
        Timezone
        <select value={timezone} onChange={(e) => setTimezone(e.target.value)}>
          {zones.map((z) => (
            <option key={z}>{z}</option>
          ))}
        </select>
      </label>
      <button disabled={submit.pending || CREATE_DISABLED} title={CREATE_DISABLED ? CREATE_DISABLED_TITLE : undefined}>
        Create tenant
      </button>
      <Alert>{submit.error}</Alert>
    </form>
  );
}
