import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentTenant } from '../../tenancy/current-tenant.decorator';
import { TenantContext } from '../../tenancy/tenant-context';
import { TenantScoped } from '../../tenancy/tenant-scoped.decorator';
import { CreateServiceBayCommand } from './cqrs/commands/create-service-bay.command';
import { ListServiceBaysQuery } from './cqrs/queries/list-service-bays.query';
import { CreateServiceBayDto } from './dto/create-service-bay.dto';
import { ListServiceBaysDto } from './dto/list-service-bays.dto';
import { ServiceBayPage } from './dto/service-bay-page.dto';
import { ServiceBay } from './service-bay.entity';

@ApiTags('Service bays')
@TenantScoped()
@Controller('service-bays')
export class ServiceBayController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  @ApiCreatedResponse({ type: ServiceBay })
  create(@CurrentTenant() tenant: TenantContext, @Body() dto: CreateServiceBayDto) {
    return this.commandBus.execute(new CreateServiceBayCommand(tenant.id, dto.dealershipId, dto.name));
  }

  @Get()
  @ApiOkResponse({ type: ServiceBayPage })
  list(@CurrentTenant() tenant: TenantContext, @Query() filter: ListServiceBaysDto) {
    return this.queryBus.execute(new ListServiceBaysQuery(tenant.id, filter, filter.dealershipId));
  }
}
