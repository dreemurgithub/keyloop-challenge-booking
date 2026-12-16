import { useState } from 'react';
import { useNavigate } from 'react-router';
import { CREATE_DISABLED, CREATE_DISABLED_TITLE } from '../demo';
import { useTenants } from '../tenant-context';
import { CreateTenantForm } from './CreateTenantForm';

export function TenantBar() {
  const { tenant, tenants, select } = useTenants();
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  // Query params (page, filters) belong to the previous tenant's data, so drop them.
  function change(id: string) {
    select(id || null);
    navigate({ search: '' }, { replace: true });
  }

  return (
    <div className="tenant-bar">
      <label>
        Tenant
        <select value={tenant?.id ?? ''} onChange={(e) => change(e.target.value)}>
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
