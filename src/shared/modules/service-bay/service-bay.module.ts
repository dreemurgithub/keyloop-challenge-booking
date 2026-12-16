import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CreateServiceBayHandler } from './cqrs/commands/create-service-bay.command';
import { ListServiceBaysHandler } from './cqrs/queries/list-service-bays.query';
import { ServiceBayController } from './service-bay.controller';
import { ServiceBay } from './service-bay.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ServiceBay])],
  controllers: [ServiceBayController],
  providers: [CreateServiceBayHandler, ListServiceBaysHandler],
})
export class ServiceBayModule {}
