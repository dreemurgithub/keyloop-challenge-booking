import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DatabaseModule } from './shared/database/database.module';
import { AppointmentModule } from './shared/modules/appointment/appointment.module';
import { CustomerModule } from './shared/modules/customer/customer.module';
import { DealershipModule } from './shared/modules/dealership/dealership.module';
import { ServiceBayModule } from './shared/modules/service-bay/service-bay.module';
import { ServiceTypeModule } from './shared/modules/service-type/service-type.module';
import { TechnicianModule } from './shared/modules/technician/technician.module';
import { TenantModule } from './shared/modules/tenant/tenant.module';
import { VehicleModule } from './shared/modules/vehicle/vehicle.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'better-sqlite3',
      database: process.env.DB_PATH ?? 'data/booking.sqlite',
      autoLoadEntities: true,
      // Fine for this challenge; a real deployment would use migrations.
      synchronize: true,
    }),
    CqrsModule.forRoot(),
    DatabaseModule,
    TenantModule,
    DealershipModule,
    ServiceBayModule,
    ServiceTypeModule,
    TechnicianModule,
    CustomerModule,
    VehicleModule,
    AppointmentModule,
  ],
})
export class AppModule {}
