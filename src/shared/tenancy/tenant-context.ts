export const TENANT_HEADER = 'x-tenant-id';

export interface TenantContext {
  id: string;
  timezone: string;
}

export interface RequestWithTenant {
  headers: Record<string, string | string[] | undefined>;
  tenant?: TenantContext;
}
