import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { api, Tenant, unwrap } from './api/client';

const STORAGE_KEY = 'booking.tenantId';

interface TenantState {
  tenant: Tenant | null;
  tenants: Tenant[];
  select: (id: string | null) => void;
  refresh: () => Promise<Tenant[]>;
}

const TenantContext = createContext<TenantState | null>(null);

export function TenantProvider({ children }: { children: ReactNode }) {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    localStorage.getItem(STORAGE_KEY),
  );

  async function refresh() {
    const list = await unwrap(api.GET('/tenants'));
    setTenants(list);
    return list;
  }

  useEffect(() => {
    refresh().catch(() => setTenants([]));
  }, []);

  function select(id: string | null) {
    if (id) localStorage.setItem(STORAGE_KEY, id);
    else localStorage.removeItem(STORAGE_KEY);
    setSelectedId(id);
  }

  const tenant = tenants.find((t) => t.id === selectedId) ?? null;
  return (
    <TenantContext.Provider value={{ tenant, tenants, select, refresh }}>
      {children}
    </TenantContext.Provider>
  );
}

export function useTenants(): TenantState {
  const ctx = useContext(TenantContext);
  if (!ctx) throw new Error('useTenants must be used inside TenantProvider');
  return ctx;
}

/** The selected tenant; only call below a component that ensures one is selected. */
export function useTenant(): Tenant {
  const { tenant } = useTenants();
  if (!tenant) throw new Error('No tenant selected');
  return tenant;
}
