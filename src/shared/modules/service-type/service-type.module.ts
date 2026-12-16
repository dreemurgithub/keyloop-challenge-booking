import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CreateServiceTypeHandler } from './cqrs/commands/create-service-type.command';
import { ListServiceTypesHandler } from './cqrs/queries/list-service-types.query';
import { ServiceTypeController } from './service-type.controller';
import { ServiceType } from './service-type.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ServiceType])],
  controllers: [ServiceTypeController],
  providers: [CreateServiceTypeHandler, ListServiceTypesHandler],
})
export class ServiceTypeModule {}
