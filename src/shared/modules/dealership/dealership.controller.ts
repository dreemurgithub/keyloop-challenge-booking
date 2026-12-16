import { Body, Controller, Get, Post } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentTenant } from '../../tenancy/current-tenant.decorator';
import { TenantContext } from '../../tenancy/tenant-context';
import { TenantScoped } from '../../tenancy/tenant-scoped.decorator';
import { CreateDealershipCommand } from './cqrs/commands/create-dealership.command';
import { ListDealershipsQuery } from './cqrs/queries/list-dealerships.query';
import { CreateDealershipDto } from './dto/create-dealership.dto';
import { Dealership } from './dealership.entity';

@ApiTags('Dealerships')
@TenantScoped()
@Controller('dealerships')
export class DealershipController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  @ApiCreatedResponse({ type: Dealership })
  create(@CurrentTenant() tenant: TenantContext, @Body() dto: CreateDealershipDto) {
    return this.commandBus.execute(new CreateDealershipCommand(tenant.id, dto.name, dto.address ?? null));
  }

  @Get()
  @ApiOkResponse({ type: [Dealership] })
  list(@CurrentTenant() tenant: TenantContext) {
    return this.queryBus.execute(new ListDealershipsQuery(tenant.id));
  }
}
