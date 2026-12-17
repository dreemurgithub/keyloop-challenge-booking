import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from './env';

/** The worker apps of ecosystem.config.js. They share the queues and Kafka group with the test workers. */
const WORKER_APPS = ['worker-appointment', 'worker-payment'];

interface Pm2Process {
  name: string;
  pm2_env: { status: string };
}

/** Runs the local PM2 CLI (a dev dependency, so it works the same on Windows). */
function pm2(...args: string[]): string {
  return execFileSync(process.execPath, [require.resolve('pm2/bin/pm2'), ...args], {
    cwd: ROOT,
    encoding: 'utf8',
  });
}

/** Whether the PM2 daemon runs. Checked first: any PM2 command would start one. */
function daemonRunning(): boolean {
  const pidFile = join(process.env.PM2_HOME ?? join(homedir(), '.pm2'), 'pm2.pid');
  if (!existsSync(pidFile)) return false;
  try {
    process.kill(Number(readFileSync(pidFile, 'utf8')), 0);
    return true;
  } catch {
    return false;
  }
}

/**
 * Stops the PM2 worker apps that are online, so they don't take the tests' jobs and Kafka messages
 * and run them against their own database. Returns a function that starts them again: call it in
 * afterAll. The API and the frontend keep running.
 */
export function pausePm2Workers(): () => void {
  if (!daemonRunning()) return () => undefined;
  const online = (JSON.parse(pm2('jlist')) as Pm2Process[])
    .filter((p) => WORKER_APPS.includes(p.name) && p.pm2_env.status === 'online')
    .map((p) => p.name);
  const apps = [...new Set(online)];
  if (apps.length) pm2('stop', ...apps);
  return () => {
    if (apps.length) pm2('start', ...apps);
  };
}
