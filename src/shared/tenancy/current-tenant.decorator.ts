import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { RequestWithTenant, TenantContext } from './tenant-context';

/** Injects the tenant resolved by TenantGuard. */
export const CurrentTenant = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): TenantContext => {
    const request = ctx.switchToHttp().getRequest<RequestWithTenant>();
    if (!request.tenant) {
      throw new Error('CurrentTenant used on a route without TenantGuard');
    }
    return request.tenant;
  },
);
