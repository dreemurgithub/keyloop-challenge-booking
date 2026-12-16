import { useState } from 'react';
import { CREATE_DISABLED, CREATE_DISABLED_TITLE } from '../demo';
import { useTenants } from '../tenant-context';
import { CreateTenantForm } from './CreateTenantForm';

export function TenantBar() {
  const { tenant, tenants, select } = useTenants();
  const [creating, setCreating] = useState(false);

  return (
    <div className="tenant-bar">
      <label>
        Tenant
        <select value={tenant?.id ?? ''} onChange={(e) => select(e.target.value || null)}>
          <option value="">— choose —</option>
          {tenants.map((t) => (
            <option key={t.id} value={t.id}>
              {t.companyName}
            </option>
          ))}
        </select>
      </label>
      {tenant && <span className="muted">Times shown in {tenant.timezone}</span>}
      <button
        className="secondary"
        disabled={CREATE_DISABLED}
        title={CREATE_DISABLED ? CREATE_DISABLED_TITLE : undefined}
        onClick={() => setCreating((c) => !c)}
      >
        {creating ? 'Close' : '+ New tenant'}
      </button>
      {creating && (
        <div className="popover">
          <CreateTenantForm onDone={() => setCreating(false)} />
        </div>
      )}
    </div>
  );
}
