import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CurrentTenant } from '../../tenancy/current-tenant.decorator';
import { TenantContext } from '../../tenancy/tenant-context';
import { TenantGuard } from '../../tenancy/tenant.guard';
import { CancelAppointmentCommand } from './cqrs/commands/cancel-appointment.command';
import { CreateAppointmentCommand } from './cqrs/commands/create-appointment.command';
import { CheckAvailabilityQuery } from './cqrs/queries/check-availability.query';
import { GetAppointmentQuery } from './cqrs/queries/get-appointment.query';
import { ListAppointmentsQuery } from './cqrs/queries/list-appointments.query';
import { CheckAvailabilityDto } from './dto/check-availability.dto';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { ListAppointmentsDto } from './dto/list-appointments.dto';

@Controller('appointments')
@UseGuards(TenantGuard)
export class AppointmentController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  create(@CurrentTenant() tenant: TenantContext, @Body() dto: CreateAppointmentDto) {
    return this.commandBus.execute(
      new CreateAppointmentCommand(
        tenant,
        dto.customerId,
        dto.vehicleId,
        dto.serviceTypeId,
        dto.dealershipId,
        dto.startTime,
        dto.notes ?? null,
      ),
    );
  }

  @Get('availability')
  checkAvailability(@CurrentTenant() tenant: TenantContext, @Query() dto: CheckAvailabilityDto) {
    return this.queryBus.execute(
      new CheckAvailabilityQuery(tenant, dto.dealershipId, dto.serviceTypeId, dto.startTime),
    );
  }

  @Get()
  list(@CurrentTenant() tenant: TenantContext, @Query() filter: ListAppointmentsDto) {
    return this.queryBus.execute(
      new ListAppointmentsQuery(tenant, filter.dealershipId, filter.from, filter.to),
    );
  }

  @Get(':id')
  get(@CurrentTenant() tenant: TenantContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.queryBus.execute(new GetAppointmentQuery(tenant, id));
  }

  @Post(':id/cancel')
  cancel(@CurrentTenant() tenant: TenantContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.commandBus.execute(new CancelAppointmentCommand(tenant, id));
  }
}
