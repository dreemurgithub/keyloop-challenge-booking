// Integration tests against the real Redis, Kafka (npm run infra:up) and worker processes.
// They run one file at a time, in file-name order: 02-seed builds the database the later files use.
/** @type {import('jest').Config} */
module.exports = {
  rootDir: __dirname,
  testEnvironment: 'node',
  testMatch: ['<rootDir>/test/**/*.spec.ts'],
  transform: { '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/test/tsconfig.json' }] },
  // Sets DB_PATH before any module of the app loads.
  setupFiles: ['<rootDir>/test/helpers/env.ts'],
  testSequencer: '<rootDir>/test/sequencer.js',
  maxWorkers: 1,
  testTimeout: 120_000,
};
