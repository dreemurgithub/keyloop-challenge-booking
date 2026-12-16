import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { isUUID } from 'class-validator';
import { DataSource } from 'typeorm';
import { Tenant } from '../modules/tenant/tenant.entity';
import { RequestWithTenant, TENANT_HEADER } from './tenant-context';

/**
 * Resolves the tenant from the `x-tenant-id` header, verifies it exists and
 * attaches it to the request. Every tenant-scoped controller uses this guard.
 */
@Injectable()
export class TenantGuard implements CanActivate {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithTenant>();
    const header = request.headers[TENANT_HEADER];
    const tenantId = Array.isArray(header) ? header[0] : header;

    if (!tenantId || !isUUID(tenantId)) {
      throw new BadRequestException(`Header ${TENANT_HEADER} must be a tenant UUID`);
    }

    const tenant = await this.dataSource
      .getRepository(Tenant)
      .findOne({ where: { id: tenantId }, select: { id: true, timezone: true } });
    if (!tenant) {
      throw new NotFoundException(`Tenant ${tenantId} not found`);
    }

    request.tenant = { id: tenant.id, timezone: tenant.timezone };
    return true;
  }
}
