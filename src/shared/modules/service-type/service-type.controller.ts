import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CurrentTenant } from '../../tenancy/current-tenant.decorator';
import { TenantContext } from '../../tenancy/tenant-context';
import { TenantGuard } from '../../tenancy/tenant.guard';
import { CreateServiceTypeCommand } from './cqrs/commands/create-service-type.command';
import { ListServiceTypesQuery } from './cqrs/queries/list-service-types.query';
import { CreateServiceTypeDto } from './dto/create-service-type.dto';

@Controller('service-types')
@UseGuards(TenantGuard)
export class ServiceTypeController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  create(@CurrentTenant() tenant: TenantContext, @Body() dto: CreateServiceTypeDto) {
    return this.commandBus.execute(
      new CreateServiceTypeCommand(tenant.id, dto.name, dto.durationMinutes),
    );
  }

  @Get()
  list(@CurrentTenant() tenant: TenantContext) {
    return this.queryBus.execute(new ListServiceTypesQuery(tenant.id));
  }
}
