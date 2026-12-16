import { Body, Controller, Get, Post } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentTenant } from '../../tenancy/current-tenant.decorator';
import { TenantContext } from '../../tenancy/tenant-context';
import { TenantScoped } from '../../tenancy/tenant-scoped.decorator';
import { CreateCustomerCommand } from './cqrs/commands/create-customer.command';
import { ListCustomersQuery } from './cqrs/queries/list-customers.query';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { Customer } from './customer.entity';

@ApiTags('Customers')
@TenantScoped()
@Controller('customers')
export class CustomerController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  @ApiCreatedResponse({ type: Customer })
  create(@CurrentTenant() tenant: TenantContext, @Body() dto: CreateCustomerDto) {
    return this.commandBus.execute(new CreateCustomerCommand(tenant.id, dto.fullName, dto.email, dto.phone ?? null));
  }

  @Get()
  @ApiOkResponse({ type: [Customer] })
  list(@CurrentTenant() tenant: TenantContext) {
    return this.queryBus.execute(new ListCustomersQuery(tenant.id));
  }
}
