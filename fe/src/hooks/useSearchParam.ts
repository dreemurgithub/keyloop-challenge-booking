import { useSearchParams } from 'react-router';

/**
 * A single query-string value kept in the URL, so it survives reloads and can be shared.
 * Setting the default value removes the param. Other params are left alone unless listed in `reset`.
 */
export function useSearchParam(name: string, fallback = '') {
  const [params, setParams] = useSearchParams();
  const value = params.get(name) ?? fallback;

  function set(next: string, reset: string[] = []) {
    setParams((prev) => {
      const out = new URLSearchParams(prev);
      if (next === fallback) out.delete(name);
      else out.set(name, next);
      reset.forEach((key) => out.delete(key));
      return out;
    });
  }

  return [value, set] as const;
}

/** The `?page=` param as a number (1 when missing or invalid). */
export function usePageParam() {
  const [raw, set] = useSearchParam('page', '1');
  const parsed = Number.parseInt(raw, 10);
  const page = Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
  return [page, (next: number) => set(String(next))] as const;
}
