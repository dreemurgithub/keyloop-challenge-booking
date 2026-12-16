import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CreateTenantHandler } from './cqrs/commands/create-tenant.command';
import { GetTenantHandler } from './cqrs/queries/get-tenant.query';
import { ListTenantsHandler } from './cqrs/queries/list-tenants.query';
import { TenantController } from './tenant.controller';
import { Tenant } from './tenant.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Tenant])],
  controllers: [TenantController],
  providers: [CreateTenantHandler, GetTenantHandler, ListTenantsHandler],
})
export class TenantModule {}
