import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CurrentTenant } from '../../tenancy/current-tenant.decorator';
import { TenantContext } from '../../tenancy/tenant-context';
import { TenantGuard } from '../../tenancy/tenant.guard';
import { CreateServiceBayCommand } from './cqrs/commands/create-service-bay.command';
import { ListServiceBaysQuery } from './cqrs/queries/list-service-bays.query';
import { CreateServiceBayDto } from './dto/create-service-bay.dto';
import { ListServiceBaysDto } from './dto/list-service-bays.dto';

@Controller('service-bays')
@UseGuards(TenantGuard)
export class ServiceBayController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  create(@CurrentTenant() tenant: TenantContext, @Body() dto: CreateServiceBayDto) {
    return this.commandBus.execute(
      new CreateServiceBayCommand(tenant.id, dto.dealershipId, dto.name),
    );
  }

  @Get()
  list(@CurrentTenant() tenant: TenantContext, @Query() filter: ListServiceBaysDto) {
    return this.queryBus.execute(new ListServiceBaysQuery(tenant.id, filter.dealershipId));
  }
}
