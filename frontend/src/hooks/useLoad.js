import { useCallback, useEffect, useRef, useState } from 'react';
import { api, peekApi } from '../services/vaultApi';

export function useLoad(url) {
  const initial = peekApi(url);
  const [data, setData] = useState(() => (initial.hit ? initial.value : null));
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(url) && !initial.hit);
  const generation = useRef(0);
  const reload = useCallback(async (opts = {}) => {
    const fresh = Boolean(opts && typeof opts === 'object' && opts.fresh);
    const current = ++generation.current;
    if (!url) {
      setData(null);
      setError(null);
      setLoading(false);
      return;
    }
    const cached = fresh ? { hit: false } : peekApi(url);
    if (cached.hit) {
      setData(cached.value);
      setError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const value = await api(url, 'GET', undefined, fresh ? { fresh: true } : {});
      if (current === generation.current) setData(value);
    } catch (e) {
      if (current === generation.current) setError(e);
    } finally {
      if (current === generation.current) setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    const counter = generation;
    reload();
    return () => { counter.current++; };
  }, [reload]);

  return { data, error, loading, reload };
}
