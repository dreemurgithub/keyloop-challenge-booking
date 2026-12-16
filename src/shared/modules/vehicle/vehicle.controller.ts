import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CurrentTenant } from '../../tenancy/current-tenant.decorator';
import { TenantContext } from '../../tenancy/tenant-context';
import { TenantGuard } from '../../tenancy/tenant.guard';
import { CreateVehicleCommand } from './cqrs/commands/create-vehicle.command';
import { ListVehiclesQuery } from './cqrs/queries/list-vehicles.query';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { ListVehiclesDto } from './dto/list-vehicles.dto';

@Controller('vehicles')
@UseGuards(TenantGuard)
export class VehicleController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  create(@CurrentTenant() tenant: TenantContext, @Body() dto: CreateVehicleDto) {
    return this.commandBus.execute(
      new CreateVehicleCommand(tenant.id, dto.customerId, dto.vin, dto.make, dto.model, dto.year),
    );
  }

  @Get()
  list(@CurrentTenant() tenant: TenantContext, @Query() filter: ListVehiclesDto) {
    return this.queryBus.execute(new ListVehiclesQuery(tenant.id, filter.customerId));
  }
}
