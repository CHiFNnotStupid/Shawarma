import { useCallback, useEffect, useRef, useState } from 'react';

export interface UsePollingResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

/**
 * Загружает данные при монтировании и периодически обновляет их,
 * только когда вкладка/приложение видимо.
 * Если передан `shouldContinue`, при возврате `false` опрос останавливается без сброса данных.
 */
export function usePolling<T>(
  fetcher: () => Promise<T>,
  intervalMs: number | null,
  deps: readonly unknown[] = [],
  shouldContinue?: (data: T) => boolean,
): UsePollingResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const shouldContinueRef = useRef(shouldContinue);
  shouldContinueRef.current = shouldContinue;

  const hasDataRef = useRef(false);

  const run = useCallback(async (isInitial: boolean) => {
    if (isInitial && !hasDataRef.current) {
      setLoading(true);
    }
    try {
      const next = await fetcherRef.current();
      hasDataRef.current = true;
      setData(next);
      setError(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ошибка загрузки';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    let activePolling = intervalMs !== null && intervalMs > 0;
    let timerId: number | undefined;

    hasDataRef.current = false;
    setData(null);
    setLoading(true);
    setError(null);

    const stopPolling = () => {
      activePolling = false;
      if (timerId !== undefined) {
        window.clearInterval(timerId);
        timerId = undefined;
      }
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };

    const safeRun = async (isInitial: boolean) => {
      if (!alive) return;
      if (isInitial && !hasDataRef.current) {
        setLoading(true);
      }
      try {
        const next = await fetcherRef.current();
        if (!alive) return;
        hasDataRef.current = true;
        setData(next);
        setError(null);
        if (shouldContinueRef.current && !shouldContinueRef.current(next)) {
          stopPolling();
        }
      } catch (err) {
        if (!alive) return;
        setError(err instanceof Error ? err.message : 'Ошибка загрузки');
      } finally {
        if (alive) setLoading(false);
      }
    };

    function onVisibilityChange() {
      if (activePolling && document.visibilityState === 'visible') {
        void safeRun(false);
      }
    }

    void safeRun(true);

    if (activePolling && intervalMs !== null) {
      timerId = window.setInterval(() => {
        if (activePolling && document.visibilityState === 'visible') {
          void safeRun(false);
        }
      }, intervalMs);
      document.addEventListener('visibilitychange', onVisibilityChange);
    }

    return () => {
      alive = false;
      stopPolling();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intervalMs, ...deps]);

  const reload = useCallback(() => run(true), [run]);

  return { data, loading, error, reload };
}
