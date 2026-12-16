import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CurrentTenant } from '../../tenancy/current-tenant.decorator';
import { TenantContext } from '../../tenancy/tenant-context';
import { TenantGuard } from '../../tenancy/tenant.guard';
import { CreateDealershipCommand } from './cqrs/commands/create-dealership.command';
import { ListDealershipsQuery } from './cqrs/queries/list-dealerships.query';
import { CreateDealershipDto } from './dto/create-dealership.dto';

@Controller('dealerships')
@UseGuards(TenantGuard)
export class DealershipController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  create(@CurrentTenant() tenant: TenantContext, @Body() dto: CreateDealershipDto) {
    return this.commandBus.execute(
      new CreateDealershipCommand(tenant.id, dto.name, dto.address ?? null),
    );
  }

  @Get()
  list(@CurrentTenant() tenant: TenantContext) {
    return this.queryBus.execute(new ListDealershipsQuery(tenant.id));
  }
}
