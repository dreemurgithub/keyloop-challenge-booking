import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CreateVehicleHandler } from './cqrs/commands/create-vehicle.command';
import { ListVehiclesHandler } from './cqrs/queries/list-vehicles.query';
import { VehicleController } from './vehicle.controller';
import { Vehicle } from './vehicle.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Vehicle])],
  controllers: [VehicleController],
  providers: [CreateVehicleHandler, ListVehiclesHandler],
})
export class VehicleModule {}
