const API_BASE = '/api';

export async function apiFetch<T>(endpoint: string, options?: RequestInit): Promise<T> {
  let token: string | null = null;
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('spot-app-store');
      if (stored) {
        token = JSON.parse(stored).state?.token ?? null;
      }
    } catch {
      // ignore parse errors
    }
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  });

  // Auto-logout on 401 (Unauthorized) — session expired
  if (res.status === 401) {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('spot-app-store');
      window.location.reload();
    }
    throw new Error('Session expired. Please log in again.');
  }

  // 403 — forbidden (wrong role, etc.) — throw error but don't reload
  if (res.status === 403) {
    const error = await res.json().catch(() => ({ error: 'Akses ditolak' }));
    throw new Error(error.error || 'Akses ditolak');
  }

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || error.message || `HTTP ${res.status}`);
  }

  return res.json();
}

export const api = {
  get: <T>(endpoint: string) => apiFetch<T>(endpoint),
  post: <T>(endpoint: string, data: unknown) => apiFetch<T>(endpoint, { method: 'POST', body: JSON.stringify(data) }),
  put: <T>(endpoint: string, data: unknown) => apiFetch<T>(endpoint, { method: 'PUT', body: JSON.stringify(data) }),
  delete: <T>(endpoint: string) => apiFetch<T>(endpoint, { method: 'DELETE' }),
};
