import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { dataSourceOptions } from './shared/database/data-source';
import { DatabaseModule } from './shared/database/database.module';
import { QueueModule } from './shared/queue/queue.module';
import { AppointmentModule } from './shared/modules/appointment/appointment.module';
import { CustomerModule } from './shared/modules/customer/customer.module';
import { DealershipModule } from './shared/modules/dealership/dealership.module';
import { PaymentModule } from './shared/modules/payment/payment.module';
import { ServiceBayModule } from './shared/modules/service-bay/service-bay.module';
import { ServiceTypeModule } from './shared/modules/service-type/service-type.module';
import { TechnicianModule } from './shared/modules/technician/technician.module';
import { TenantModule } from './shared/modules/tenant/tenant.module';
import { VehicleModule } from './shared/modules/vehicle/vehicle.module';

@Module({
  imports: [
    // Schema is managed by migrations (npm run db:migrate), never synchronize.
    TypeOrmModule.forRoot({ ...dataSourceOptions, autoLoadEntities: true }),
    CqrsModule.forRoot(),
    DatabaseModule,
    QueueModule,
    TenantModule,
    DealershipModule,
    ServiceBayModule,
    ServiceTypeModule,
    TechnicianModule,
    CustomerModule,
    VehicleModule,
    AppointmentModule,
    PaymentModule,
  ],
})
export class AppModule {}
