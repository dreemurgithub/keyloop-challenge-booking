import { resolve } from 'node:path';

/**
 * Test settings, loaded by Jest (setupFiles) before each spec file, so before the app reads them.
 * Spawned processes (seed, workers) inherit them through process.env.
 *
 * - DB_PATH: a separate SQLite file, so the tests never touch data/booking.sqlite.
 */
export const ROOT = resolve(__dirname, '..', '..');

process.env.DB_PATH ??= resolve(ROOT, 'data', 'test.sqlite');
process.env.NO_COLOR ??= '1';
