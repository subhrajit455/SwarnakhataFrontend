import {
  setCachedData,
  getCachedData,
  enqueueOfflineAction,
  getOfflineQueue,
  removeOfflineAction,
} from './offlineStore';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export function getToken() {
  return localStorage.getItem('sk_token') || '';
}

export function resolveApiUrl(path) {
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export async function apiFetch(path, options = {}, cacheKey = null) {
  const token = getToken();
  const url = resolveApiUrl(path);
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  try {
    const res = await fetch(url, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    if (cacheKey && (!options.method || options.method === 'GET')) {
      await setCachedData(cacheKey, data);
    }
    return data;
  } catch (err) {
    // Offline fallback for GET requests
    if ((!options.method || options.method === 'GET') && cacheKey && !navigator.onLine) {
      const cached = await getCachedData(cacheKey, null);
      if (cached) return { ...cached, _fromOfflineCache: true };
    }

    // Queue write operations when offline
    if (options.method && options.method !== 'GET' && !navigator.onLine) {
      await enqueueOfflineAction({
        path,
        method: options.method,
        body: options.body ? JSON.parse(options.body) : {},
      });
      return { _queuedOffline: true, message: 'Saved offline in IndexedDB. Will auto-sync when online.' };
    }

    throw err;
  }
}

export async function syncOfflineQueue() {
  if (!navigator.onLine) return { synced: 0, remaining: (await getOfflineQueue()).length };
  const queue = await getOfflineQueue();
  let synced = 0;
  for (const item of queue) {
    try {
      await apiFetch(item.path, {
        method: item.method,
        body: JSON.stringify(item.body),
      });
      await removeOfflineAction(item.id);
      synced += 1;
    } catch {
      // Keep in queue if server rejects or network drops mid-sync
    }
  }
  const remaining = (await getOfflineQueue()).length;
  return { synced, remaining };
}
