import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiCreatedResponse, ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CreateTenantCommand } from './cqrs/commands/create-tenant.command';
import { GetTenantQuery } from './cqrs/queries/get-tenant.query';
import { ListTenantsQuery } from './cqrs/queries/list-tenants.query';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { Tenant } from './tenant.entity';

@ApiTags('Tenants')
@Controller('tenants')
export class TenantController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  @ApiCreatedResponse({ type: Tenant })
  create(@Body() dto: CreateTenantDto) {
    return this.commandBus.execute(new CreateTenantCommand(dto.companyName, dto.timezone));
  }

  @Get()
  @ApiOkResponse({ type: [Tenant] })
  list() {
    return this.queryBus.execute(new ListTenantsQuery());
  }

  @Get(':id')
  @ApiOkResponse({ type: Tenant })
  @ApiNotFoundResponse()
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.queryBus.execute(new GetTenantQuery(id));
  }
}
