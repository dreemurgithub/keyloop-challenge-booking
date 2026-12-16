import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { DB_PATH } from '../shared/database/data-source';

/**
 * Diffs the entities against the database and writes a TypeScript migration.
 *
 *   npm run migration:generate              # prompts for the name
 *   npm run migration:generate -- AddFooBar # name given up front
 *
 * The database must be up to date first (npm run db:migrate), otherwise the
 * diff will include changes from migrations that have not been applied yet.
 */
async function askName(): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return await rl.question('Migration name (e.g. AddVehicleColor): ');
  } finally {
    rl.close();
  }
}

function toPascalCase(input: string): string {
  return input
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join('');
}

async function main() {
  const raw = process.argv[2] ?? (await askName());
  const name = toPascalCase(raw.trim());
  if (!name || !/^[A-Za-z]/.test(name)) {
    console.error('A migration name starting with a letter is required.');
    process.exit(1);
  }

  if (DB_PATH !== ':memory:') mkdirSync(dirname(DB_PATH), { recursive: true });

  const root = join(__dirname, '..', '..');
  const dataSourceFile = relative(root, join(__dirname, '..', 'shared', 'database', 'data-source.ts'));
  const migrationPath = relative(root, join(__dirname, '..', 'shared', 'database', 'migrations', name));

  const result = spawnSync(
    'npx',
    ['typeorm-ts-node-commonjs', 'migration:generate', migrationPath, '-d', dataSourceFile, '--pretty'],
    { cwd: root, stdio: 'inherit' },
  );
  process.exit(result.status ?? 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
