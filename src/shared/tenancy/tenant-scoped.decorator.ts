import { applyDecorators, UseGuards } from '@nestjs/common';
import { ApiBadRequestResponse, ApiHeader, ApiNotFoundResponse } from '@nestjs/swagger';
import { TENANT_HEADER } from './tenant-context';
import { TenantGuard } from './tenant.guard';

/** Requires the tenant header on every route of a controller and documents it. */
export function TenantScoped() {
  return applyDecorators(
    UseGuards(TenantGuard),
    ApiHeader({ name: TENANT_HEADER, required: true, description: 'Tenant UUID' }),
    ApiBadRequestResponse({ description: 'Validation failed or tenant header missing/invalid' }),
    ApiNotFoundResponse({ description: 'Tenant or referenced record not found in this tenant' }),
  );
}
