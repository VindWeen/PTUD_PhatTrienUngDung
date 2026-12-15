// Only JSON reads used by pages. Downloads and live staleness checks stay uncached.
export function readCacheKey(config) {
  if ((config.method || 'GET').toUpperCase() !== 'GET') return null;
  if (config.responseType === 'blob') return null;
  const rawUrl = config.url || '';
  const queryIndex = rawUrl.indexOf('?');
  const path = queryIndex >= 0 ? rawUrl.slice(0, queryIndex) : rawUrl;
  const queryString = queryIndex >= 0 ? rawUrl.slice(queryIndex + 1) : '';
  if (/(\/download|\/stale-check|\.csv)$/i.test(path)) return null;
  const allowed = /^(\/me\/profile|\/me\/cv|\/me\/calendar\/events|\/cv\/templates|\/organizations(?:\/\d+(?:\/(?:members|access|link-requests|join-requests|regulations))?)?|\/organization-invitations|\/organization-join-requests|\/regulations(?:\/.*)?|\/achievements(?:\/catalogs|\/\d+(?:\/evidences)?)?|\/kpi\/goals|\/reports|\/notifications|\/ai\/evaluations\/structured\/(?:latest|\d+|history))$/.test(path);
  if (!allowed) return null;
  const merged = new Map();
  if (queryString) {
    for (const [key, value] of new URLSearchParams(queryString).entries()) {
      const current = merged.get(key);
      merged.set(key, current === undefined ? value : Array.isArray(current) ? [...current, value] : [current, value]);
    }
  }
  for (const [key, value] of Object.entries(config.params || {})) {
    if (value !== undefined && value !== null) {
      merged.set(key, Array.isArray(value) ? value.map(String) : String(value));
    }
  }
  const params = [...merged.entries()].sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify([path, params]);
}
