import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentTenant } from '../../tenancy/current-tenant.decorator';
import { TenantContext } from '../../tenancy/tenant-context';
import { TenantScoped } from '../../tenancy/tenant-scoped.decorator';
import { CreateTechnicianCommand } from './cqrs/commands/create-technician.command';
import { ListTechniciansQuery } from './cqrs/queries/list-technicians.query';
import { CreateTechnicianDto } from './dto/create-technician.dto';
import { ListTechniciansDto } from './dto/list-technicians.dto';
import { TechnicianPage } from './dto/technician-page.dto';
import { Technician } from './technician.entity';

@ApiTags('Technicians')
@TenantScoped()
@Controller('technicians')
export class TechnicianController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  @ApiCreatedResponse({ type: Technician })
  create(@CurrentTenant() tenant: TenantContext, @Body() dto: CreateTechnicianDto) {
    return this.commandBus.execute(new CreateTechnicianCommand(tenant.id, dto.dealershipId, dto.name, dto.serviceTypeIds));
  }

  @Get()
  @ApiOkResponse({ type: TechnicianPage })
  list(@CurrentTenant() tenant: TenantContext, @Query() filter: ListTechniciansDto) {
    return this.queryBus.execute(new ListTechniciansQuery(tenant.id, filter, filter.dealershipId));
  }
}
