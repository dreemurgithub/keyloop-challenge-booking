import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CreateTechnicianHandler } from './cqrs/commands/create-technician.command';
import { ListTechniciansHandler } from './cqrs/queries/list-technicians.query';
import { TechnicianQualification } from './technician-qualification.entity';
import { TechnicianController } from './technician.controller';
import { Technician } from './technician.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Technician, TechnicianQualification])],
  controllers: [TechnicianController],
  providers: [CreateTechnicianHandler, ListTechniciansHandler],
})
export class TechnicianModule {}
