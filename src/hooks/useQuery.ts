import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react';

export interface QueryResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
  setData: (value: T | null) => void;
}

/**
 * Runs an async loader whenever the screen gains focus (and when the loader's
 * dependencies change). Results from a stale run are ignored, which avoids
 * flicker when navigating quickly between tabs.
 */
export function useQuery<T>(loader: () => Promise<T>, deps: DependencyList = []): QueryResult<T> {
  const loaderRef = useRef(loader);
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    loaderRef.current = loader;
  }, [loader]);

  const refresh = useCallback(() => setVersion((value) => value + 1), []);
  const depsKey = deps.map((dep) => String(dep)).join('|');

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      setError(null);

      loaderRef
        .current()
        .then((result) => {
          if (!active) return;
          setData(result);
        })
        .catch((cause: unknown) => {
          if (!active) return;
          setError(cause instanceof Error ? cause.message : 'Gagal memuat data.');
        })
        .finally(() => {
          if (!active) return;
          setLoading(false);
        });

      return () => {
        active = false;
      };
      // `version` (manual refresh) and `depsKey` (caller deps) intentionally
      // retrigger the focused query even though they are not read directly.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [version, depsKey]),
  );

  return { data, loading, error, refresh, setData };
}
