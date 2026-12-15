import { useCallback, useEffect, useRef, useState } from 'react';
import { api, array, peekApi } from '../services/vaultApi';

function peekCollection(url) {
  if (!url) return { hit: false, value: null };
  const sep = url.includes('?') ? '&' : '?';
  const rows = [];
  let page = 1;
  while (true) {
    const cached = peekApi(`${url}${sep}pageSize=100&page=${page}`);
    if (!cached.hit) return { hit: false, value: null };
    const batch = array(cached.value);
    rows.push(...batch);
    if (batch.length < 100 || (cached.value?.total != null && rows.length >= cached.value.total)) {
      return { hit: true, value: { items: rows, total: rows.length } };
    }
    page++;
  }
}

export function useCollection(url) {
  const initial = peekCollection(url);
  const [data, setData] = useState(() => (initial.hit ? initial.value : null));
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(url) && !initial.hit);
  const generation = useRef(0);
  const hasData = useRef(initial.hit);
  const reload = useCallback(async ({ silent = false, fresh = false } = {}) => {
    const current = ++generation.current;
    if (!url) { hasData.current = false; setData(null); setError(null); setLoading(false); return; }
    if (!fresh) {
      const cached = peekCollection(url);
      if (cached.hit) {
        hasData.current = true;
        setData(cached.value);
        setError(null);
        setLoading(false);
        return;
      }
    }
    if (!silent && !hasData.current) setLoading(true);
    setError(null);
    try {
      const rows = [];
      let page = 1;
      while (true) {
        const result = await api(`${url}${url.includes('?') ? '&' : '?'}pageSize=100&page=${page}`, 'GET', undefined, fresh ? { fresh: true } : {});
        if (current !== generation.current) return;
        const batch = array(result);
        rows.push(...batch);
        if (batch.length < 100 || (result.total != null && rows.length >= result.total)) break;
        page++;
      }
      hasData.current = true;
      setData({ items: rows, total: rows.length });
    } catch (e) {
      if (current === generation.current) setError(e);
    } finally {
      if (current === generation.current) setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    const counter = generation;
    const cached = peekCollection(url);
    hasData.current = cached.hit;
    if (cached.hit) {
      setData(cached.value);
      setError(null);
      setLoading(false);
      return () => { counter.current++; };
    }
    reload();
    return () => { counter.current++; };
  }, [reload, url]);

  return { data, error, loading, reload };
}
