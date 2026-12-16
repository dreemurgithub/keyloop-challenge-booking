import { Body, Controller, Get, Post } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentTenant } from '../../tenancy/current-tenant.decorator';
import { TenantContext } from '../../tenancy/tenant-context';
import { TenantScoped } from '../../tenancy/tenant-scoped.decorator';
import { CreateServiceTypeCommand } from './cqrs/commands/create-service-type.command';
import { ListServiceTypesQuery } from './cqrs/queries/list-service-types.query';
import { CreateServiceTypeDto } from './dto/create-service-type.dto';
import { ServiceType } from './service-type.entity';

@ApiTags('Service types')
@TenantScoped()
@Controller('service-types')
export class ServiceTypeController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  @ApiCreatedResponse({ type: ServiceType })
  create(@CurrentTenant() tenant: TenantContext, @Body() dto: CreateServiceTypeDto) {
    return this.commandBus.execute(new CreateServiceTypeCommand(tenant.id, dto.name, dto.durationMinutes));
  }

  @Get()
  @ApiOkResponse({ type: [ServiceType] })
  list(@CurrentTenant() tenant: TenantContext) {
    return this.queryBus.execute(new ListServiceTypesQuery(tenant.id));
  }
}
