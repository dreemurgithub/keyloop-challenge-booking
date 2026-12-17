import { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module';

/** The API's modules without HTTP: run commands and queries the way the controllers do. */
export interface TestApp {
  app: INestApplicationContext;
  dataSource: DataSource;
  commands: CommandBus;
  queries: QueryBus;
  close(): Promise<void>;
}

export async function bootApp(): Promise<TestApp> {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  return {
    app,
    dataSource: app.get<DataSource>(getDataSourceToken()),
    commands: app.get(CommandBus),
    queries: app.get(QueryBus),
    close: () => app.close(),
  };
}
