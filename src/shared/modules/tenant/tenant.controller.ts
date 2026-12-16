import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CreateTenantCommand } from './cqrs/commands/create-tenant.command';
import { GetTenantQuery } from './cqrs/queries/get-tenant.query';
import { ListTenantsQuery } from './cqrs/queries/list-tenants.query';
import { CreateTenantDto } from './dto/create-tenant.dto';

@Controller('tenants')
export class TenantController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  create(@Body() dto: CreateTenantDto) {
    return this.commandBus.execute(new CreateTenantCommand(dto.companyName, dto.timezone));
  }

  @Get()
  list() {
    return this.queryBus.execute(new ListTenantsQuery());
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.queryBus.execute(new GetTenantQuery(id));
  }
}
