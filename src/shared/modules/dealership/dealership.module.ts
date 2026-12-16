import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CreateDealershipHandler } from './cqrs/commands/create-dealership.command';
import { ListDealershipsHandler } from './cqrs/queries/list-dealerships.query';
import { DealershipController } from './dealership.controller';
import { Dealership } from './dealership.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Dealership])],
  controllers: [DealershipController],
  providers: [CreateDealershipHandler, ListDealershipsHandler],
})
export class DealershipModule {}
