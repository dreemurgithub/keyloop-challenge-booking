import 'reflect-metadata';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import dataSource, { DB_PATH } from '../shared/database/data-source';

/**
 * Creates the SQLite database file (if missing) and applies every migration.
 *
 *   npm run db:create            # create / bring up to date
 *   npm run db:reset             # drop every table first, then rebuild from migrations
 */
async function main() {
  const reset = process.argv.includes('--reset');
  if (DB_PATH !== ':memory:') mkdirSync(dirname(DB_PATH), { recursive: true });

  await dataSource.initialize();
  try {
    if (reset) {
      await dataSource.dropDatabase();
      console.log(`Dropped all tables in ${DB_PATH}`);
    }
    const applied = await dataSource.runMigrations({ transaction: 'each' });
    console.log(
      applied.length
        ? `Applied ${applied.length} migration(s): ${applied.map((m) => m.name).join(', ')}`
        : 'No pending migrations',
    );
    console.log(`Database ready at ${DB_PATH}`);
  } finally {
    await dataSource.destroy();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
