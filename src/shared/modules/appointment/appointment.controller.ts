import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentTenant } from '../../tenancy/current-tenant.decorator';
import { TenantContext } from '../../tenancy/tenant-context';
import { TenantScoped } from '../../tenancy/tenant-scoped.decorator';
import { AppointmentView } from './appointment.view';
import { CancelAppointmentCommand } from './cqrs/commands/cancel-appointment.command';
import { CreateAppointmentCommand } from './cqrs/commands/create-appointment.command';
import { CheckAvailabilityQuery } from './cqrs/queries/check-availability.query';
import { GetDayScheduleQuery } from './cqrs/queries/get-day-schedule.query';
import { GetAppointmentQuery } from './cqrs/queries/get-appointment.query';
import { ListAppointmentsQuery } from './cqrs/queries/list-appointments.query';
import { AppointmentPage } from './dto/appointment-page.dto';
import { AvailabilityResult } from './dto/availability-result.dto';
import { CheckAvailabilityDto } from './dto/check-availability.dto';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { DayScheduleResult } from './dto/day-schedule-result.dto';
import { DayScheduleDto } from './dto/day-schedule.dto';
import { ListAppointmentsDto } from './dto/list-appointments.dto';

@ApiTags('Appointments')
@TenantScoped()
@Controller('appointments')
export class AppointmentController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Book an appointment',
    description:
      'Assigns a free service bay and a free technician qualified for the service type, ' +
      'both for the whole service duration.',
  })
  @ApiCreatedResponse({ type: AppointmentView })
  @ApiConflictResponse({ description: 'No service bay or no qualified technician is free' })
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
  @ApiOperation({ summary: 'Preview free bays and qualified technicians without booking' })
  @ApiOkResponse({ type: AvailabilityResult })
  checkAvailability(@CurrentTenant() tenant: TenantContext, @Query() dto: CheckAvailabilityDto) {
    return this.queryBus.execute(
      new CheckAvailabilityQuery(tenant, dto.dealershipId, dto.serviceTypeId, dto.startTime),
    );
  }

  @Get('schedule')
  @ApiOperation({ summary: 'Bays and technicians of a dealership with their booked times on one day' })
  @ApiOkResponse({ type: DayScheduleResult })
  daySchedule(@CurrentTenant() tenant: TenantContext, @Query() dto: DayScheduleDto) {
    return this.queryBus.execute(
      new GetDayScheduleQuery(tenant, dto.dealershipId, dto.date, dto.serviceTypeId),
    );
  }

  @Get()
  @ApiOkResponse({ type: AppointmentPage, description: 'Includes related records' })
  list(@CurrentTenant() tenant: TenantContext, @Query() filter: ListAppointmentsDto) {
    return this.queryBus.execute(
      new ListAppointmentsQuery(tenant, filter, filter.dealershipId, filter.from, filter.to),
    );
  }

  @Get(':id')
  @ApiOkResponse({ type: AppointmentView, description: 'Includes related records' })
  get(@CurrentTenant() tenant: TenantContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.queryBus.execute(new GetAppointmentQuery(tenant, id));
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel an appointment, freeing its bay and technician' })
  @ApiOkResponse({ type: AppointmentView })
  @ApiConflictResponse({ description: 'Appointment is already cancelled' })
  cancel(@CurrentTenant() tenant: TenantContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.commandBus.execute(new CancelAppointmentCommand(tenant, id));
  }
}
