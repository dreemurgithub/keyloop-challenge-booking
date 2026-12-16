import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CurrentTenant } from '../../tenancy/current-tenant.decorator';
import { TenantContext } from '../../tenancy/tenant-context';
import { TenantGuard } from '../../tenancy/tenant.guard';
import { CreateTechnicianCommand } from './cqrs/commands/create-technician.command';
import { ListTechniciansQuery } from './cqrs/queries/list-technicians.query';
import { CreateTechnicianDto } from './dto/create-technician.dto';
import { ListTechniciansDto } from './dto/list-technicians.dto';

@Controller('technicians')
@UseGuards(TenantGuard)
export class TechnicianController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  create(@CurrentTenant() tenant: TenantContext, @Body() dto: CreateTechnicianDto) {
    return this.commandBus.execute(
      new CreateTechnicianCommand(tenant.id, dto.dealershipId, dto.name, dto.serviceTypeIds),
    );
  }

  @Get()
  list(@CurrentTenant() tenant: TenantContext, @Query() filter: ListTechniciansDto) {
    return this.queryBus.execute(new ListTechniciansQuery(tenant.id, filter.dealershipId));
  }
}
