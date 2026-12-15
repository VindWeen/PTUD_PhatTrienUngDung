import { request } from './request';
import { peekReadCache } from './readCache';
import { readCacheKey } from './readCachePolicy';

export const api = (url, method = 'GET', data, options = {}) => request({
  url,
  method,
  data,
  ...(data instanceof FormData ? { headers: { 'Content-Type': undefined } } : {}),
  ...options
});

export function peekApi(url, options = {}) {
  if (!url) return { hit: false, value: undefined };
  return peekReadCache(readCacheKey({ url, method: 'GET', ...options }));
}

export const array = value => Array.isArray(value) ? value : value?.items || [];

export async function saveBlob(url, filename, method = 'GET', data) {
  const blob = await api(url, method, data, { responseType: 'blob' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}
