import { ChildProcess, spawn } from 'node:child_process';
import { once } from 'node:events';
import { WorkerGroup } from '../../src/worker/worker-group';
import { ROOT } from './env';

/** Runs a TypeScript entry file from src/ the way the dev scripts do (ts-node, no build). */
export function spawnTs(entry: string, args: string[] = []): ChildProcess {
  return spawn(
    process.execPath,
    ['--no-experimental-strip-types', '-r', 'ts-node/register/transpile-only', entry, ...args],
    { cwd: ROOT, env: process.env, stdio: ['ignore', 'pipe', 'pipe'] },
  );
}

/** Runs a script to the end. Resolves with its output, rejects when it exits with an error. */
export async function runTs(entry: string, args: string[] = []): Promise<string> {
  const child = spawnTs(entry, args);
  let output = '';
  child.stdout!.on('data', (d) => (output += d));
  child.stderr!.on('data', (d) => (output += d));
  const [code] = (await once(child, 'exit')) as [number | null];
  if (code !== 0) throw new Error(`${entry} exited with ${code}:\n${output}`);
  return output;
}

/** A worker process (src/worker/main/<group>.main.ts), like one PM2 instance. Stop it in afterAll. */
export class WorkerProcess {
  private child?: ChildProcess;
  private output = '';

  constructor(readonly group: WorkerGroup) {}

  /** Everything the current or last process printed. */
  get logs(): string {
    return this.output;
  }

  /** Starts the process and waits until it consumes its queues (and, for appointment, Kafka). */
  async start(timeoutMs = 60_000): Promise<void> {
    if (this.child) throw new Error(`worker-${this.group} is already running`);
    this.output = '';
    const child = spawnTs(`src/worker/main/${this.group}.main.ts`);
    this.child = child;
    child.on('exit', () => {
      if (this.child === child) this.child = undefined;
    });

    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(
        () => fail(new Error(`worker-${this.group} not ready after ${timeoutMs} ms`)),
        timeoutMs,
      );
      const onData = (d: Buffer) => {
        this.output += d;
        // Logged by startWorker after every module (including the Kafka consumer) has started.
        if (this.output.includes('Started, queues:')) done();
      };
      const onExit = (code: number | null) =>
        fail(new Error(`worker-${this.group} exited with ${code} while starting`));
      const cleanup = () => {
        clearTimeout(timer);
        child.off('exit', onExit);
      };
      const done = () => {
        cleanup();
        resolve();
      };
      const fail = (e: Error) => {
        cleanup();
        child.kill('SIGKILL');
        reject(new Error(`${e.message}\n${this.output}`));
      };
      child.stdout!.on('data', onData);
      child.stderr!.on('data', onData);
      child.on('exit', onExit);
    });
  }

  /** Crashes the process: SIGKILL, no shutdown hooks, the Kafka consumer doesn't leave its group. */
  async kill(): Promise<void> {
    await this.signal('SIGKILL');
  }

  /** Stops the process gracefully (SIGTERM), like `pm2 stop`. */
  async stop(): Promise<void> {
    const child = this.child;
    if (!child) return;
    const force = setTimeout(() => child.kill('SIGKILL'), 15_000);
    await this.signal('SIGTERM');
    clearTimeout(force);
  }

  private async signal(signal: NodeJS.Signals): Promise<void> {
    const child = this.child;
    if (!child || child.exitCode !== null || child.signalCode !== null) return;
    const exited = once(child, 'exit');
    child.kill(signal);
    await exited;
  }
}
