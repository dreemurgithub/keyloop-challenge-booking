import 'reflect-metadata';
import { join } from 'node:path';
import { DataSource, DataSourceOptions } from 'typeorm';

export const DB_PATH = process.env.DB_PATH ?? 'data/booking.sqlite';

/**
 * Single source of truth for the database connection. Used by the Nest app,
 * the TypeORM CLI (migration:generate / migration:run) and the db scripts.
 * Globs match both .ts (ts-node) and .js (compiled dist).
 */
export const dataSourceOptions: DataSourceOptions = {
  type: 'better-sqlite3',
  database: DB_PATH,
  entities: [join(__dirname, '..', 'modules', '**', '*.entity.{ts,js}')],
  migrations: [join(__dirname, 'migrations', '*.{ts,js}')],
  synchronize: false,
};

export default new DataSource(dataSourceOptions);
