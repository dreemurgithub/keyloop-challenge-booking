import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CurrentTenant } from '../../tenancy/current-tenant.decorator';
import { TenantContext } from '../../tenancy/tenant-context';
import { TenantGuard } from '../../tenancy/tenant.guard';
import { CreateCustomerCommand } from './cqrs/commands/create-customer.command';
import { ListCustomersQuery } from './cqrs/queries/list-customers.query';
import { CreateCustomerDto } from './dto/create-customer.dto';

@Controller('customers')
@UseGuards(TenantGuard)
export class CustomerController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  create(@CurrentTenant() tenant: TenantContext, @Body() dto: CreateCustomerDto) {
    return this.commandBus.execute(
      new CreateCustomerCommand(tenant.id, dto.fullName, dto.email, dto.phone ?? null),
    );
  }

  @Get()
  list(@CurrentTenant() tenant: TenantContext) {
    return this.queryBus.execute(new ListCustomersQuery(tenant.id));
  }
}
