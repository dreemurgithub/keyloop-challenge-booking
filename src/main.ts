import 'reflect-metadata';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { DB_PATH } from './shared/database/data-source';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';

async function bootstrap() {
  if (DB_PATH !== ':memory:') mkdirSync(dirname(DB_PATH), { recursive: true });

  const app = await NestFactory.create(AppModule);
  configureApp(app);
  await app.listen(Number(process.env.PORT ?? 3000));
}

void bootstrap();
