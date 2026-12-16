import { DynamicModule, Module, Type } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { dataSourceOptions } from '../shared/database/data-source';
import { QueueModule } from '../shared/queue/queue.module';

/** Root module of the worker process. No HTTP: only queue consumers and their DB access. */
@Module({})
export class WorkerModule {
  static forQueues(queues: Type[]): DynamicModule {
    return {
      module: WorkerModule,
      imports: [
        TypeOrmModule.forRoot({ ...dataSourceOptions, autoLoadEntities: true }),
        QueueModule,
        ...queues,
      ],
    };
  }
}
