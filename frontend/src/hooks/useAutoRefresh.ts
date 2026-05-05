import { useState, useEffect, useCallback } from 'react';

export function useAutoRefresh<T>(
  fetchFn: () => Promise<any>,
  extractData: (res: any) => T,
  initialData: T,
  intervalMs = 10000
) {
  const [data, setData] = useState<T>(initialData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetch = useCallback(async () => {
    try {
      const res = await fetchFn();
      setData(extractData(res.data));
      setLastUpdated(new Date());
      setError(null);
    } catch (err) {
      setError('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  }, [fetchFn, extractData]);

  useEffect(() => {
    fetch();
    const interval = setInterval(fetch, intervalMs);
    return () => clearInterval(interval);
  }, [fetch, intervalMs]);

  return { data, loading, error, lastUpdated, refetch: fetch };
}