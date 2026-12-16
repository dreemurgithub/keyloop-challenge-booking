// PM2 processes. Build first: PM2 runs the compiled dist/ and fe/dist (npm run pm2:start builds both).
// Redis must be up (npm run infra:up). The processes reach it through the port Docker publishes.
//
// Workers: one app per entry file src/worker/main/<group>.main.ts, which lists the group's queues.
// `instances` is how many processes run it; Redis spreads the jobs between them.
// Jobs at once inside one process: the queue's *_CONCURRENCY constant.

const redis = { REDIS_HOST: 'localhost', REDIS_PORT: '6380' };

const worker = {
  cwd: __dirname,
  exec_mode: 'fork',
  autorestart: true,
  max_memory_restart: '500M',
  // Lets BullMQ finish the jobs in progress before PM2 kills the process.
  kill_timeout: 30000,
};

module.exports = {
  apps: [
    {
      name: 'booking-api',
      cwd: __dirname,
      script: 'dist/main.js',
      // Keep 1: SQLite, and UnitOfWork only orders writes inside one process.
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '300M',
      env: { NODE_ENV: 'production', PORT: '3000', ...redis },
    },
    {
      name: 'booking-fe',
      cwd: `${__dirname}/fe`,
      // Runs vite's JS entry with node (not `npm run preview`), so it works the same on Windows.
      // Serves the built fe/dist on :3001 and proxies /api/* to the API on :3000.
      script: 'node_modules/vite/bin/vite.js',
      args: 'preview',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '200M',
      env: { NODE_ENV: 'production', API_TARGET: 'http://localhost:3000' },
    },
    {
      ...worker,
      name: 'worker-appointment',
      script: 'dist/worker/main/appointment.main.js',
      instances: 2,
      env: { NODE_ENV: 'production', ...redis },
    },
    {
      ...worker,
      name: 'worker-reserved',
      script: 'dist/worker/main/reserved.main.js',
      instances: 1,
      env: { NODE_ENV: 'production', ...redis },
    },
  ],
};
