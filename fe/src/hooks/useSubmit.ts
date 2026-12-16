import { useState } from 'react';

/** Wraps an async action with pending + error state. */
export function useSubmit<A extends unknown[], R>(action: (...args: A) => Promise<R>) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | undefined>();

  async function run(...args: A): Promise<R | undefined> {
    setPending(true);
    setError(undefined);
    try {
      return await action(...args);
    } catch (e) {
      setError((e as Error).message);
      return undefined;
    } finally {
      setPending(false);
    }
  }

  return { run, pending, error, clearError: () => setError(undefined) };
}
