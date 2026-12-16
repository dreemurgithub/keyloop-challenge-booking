import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { dataSourceOptions } from '../shared/database/data-source';
import { QueueModule } from '../shared/queue/queue.module';
import { AppointmentWorkerModule } from './appointment/appointment-worker.module';

/** Root module of the worker process. No HTTP: only queue consumers and their DB access. */
@Module({
  imports: [
    TypeOrmModule.forRoot({ ...dataSourceOptions, autoLoadEntities: true }),
    QueueModule,
    AppointmentWorkerModule,
  ],
})
export class WorkerModule {}
