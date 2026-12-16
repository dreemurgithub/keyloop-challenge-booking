import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';

/**
 * Runs write transactions one at a time.
 *
 * TypeORM's SQLite drivers share a single connection/query runner, so two
 * overlapping `dataSource.transaction()` calls would silently nest instead of
 * isolating. SQLite only allows one writer anyway, so we queue them. This is
 * also what makes booking's "check availability, then insert" atomic: no other
 * booking can commit in between.
 */
@Injectable()
export class UnitOfWork {
  private tail: Promise<unknown> = Promise.resolve();

  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  run<T>(work: (manager: EntityManager) => Promise<T>): Promise<T> {
    const result = this.tail.then(() => this.dataSource.transaction(work));
    this.tail = result.catch(() => undefined);
    return result;
  }
}
