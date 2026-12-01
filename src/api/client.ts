import { API_BASE_URL } from '../config/env';
import type {
  AuditorDashboardResponse,
  CreateUserPayload,
  LoadPalletPayload,
  LoginResponse,
  Pallet,
  ShuttleStatus,
  StockMovement,
  UnloadPalletPayload,
  UpdateUserPayload,
  User,
  WarehouseMapResponse,
} from '../types/wms';

export const ACCESS_TOKEN_KEY = 'wms_access_token';
export const REFRESH_TOKEN_KEY = 'wms_refresh_token';
export const USER_STORAGE_KEY = 'wms_user';

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export function extractErrorMessage(data: unknown, fallback = 'Request failed.'): string {
  if (!data) return fallback;
  if (typeof data === 'string') return data;
  if (typeof data === 'object') {
    const record = data as Record<string, unknown>;
    if (typeof record.detail === 'string') return record.detail;
    const messages: string[] = [];
    for (const [key, value] of Object.entries(record)) {
      if (Array.isArray(value) && value.length > 0) {
        messages.push(`${key}: ${value.map(String).join(', ')}`);
      } else if (typeof value === 'string') {
        messages.push(`${key}: ${value}`);
      }
    }
    if (messages.length > 0) return messages.join(' | ');
  }
  return fallback;
}

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorized = handler;
}

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshToken(): Promise<string | null> {
  const refresh = localStorage.getItem(REFRESH_TOKEN_KEY);
  if (!refresh) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/refresh/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh }),
        });
        if (!res.ok) return null;
        const json = (await res.json()) as { access?: string };
        if (json.access) {
          localStorage.setItem(ACCESS_TOKEN_KEY, json.access);
          return json.access;
        }
        return null;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  { skipAuth = false, retryOn401 = true }: { skipAuth?: boolean; retryOn401?: boolean } = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (!skipAuth) {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && !skipAuth && retryOn401) {
    const newAccess = await tryRefreshToken();
    if (newAccess) {
      return request<T>(path, options, { skipAuth, retryOn401: false });
    }
    onUnauthorized?.();
  }

  let data: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    if (res.status === 401 && !skipAuth) {
      onUnauthorized?.();
    }
    throw new ApiError(extractErrorMessage(data, `HTTP ${res.status}`), res.status, data);
  }

  return data as T;
}

export const api = {
  login(username: string, password: string): Promise<LoginResponse> {
    return request<LoginResponse>(
      '/api/auth/login/',
      {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      },
      { skipAuth: true, retryOn401: false }
    );
  },

  me(): Promise<User> {
    return request<User>('/api/auth/me/');
  },

  getWarehouseMap(): Promise<WarehouseMapResponse> {
    return request<WarehouseMapResponse>('/api/warehouse/map/');
  },

  loadPallet(payload: LoadPalletPayload): Promise<{ detail: string; pallet: Pallet; movement: StockMovement }> {
    return request('/api/warehouse/load/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  unloadPallet(payload: UnloadPalletPayload): Promise<{ detail: string; movement: StockMovement }> {
    return request('/api/warehouse/unload/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getShuttle(): Promise<ShuttleStatus> {
    return request<ShuttleStatus>('/api/warehouse/shuttle/');
  },

  getPallets(): Promise<Pallet[]> {
    return request<Pallet[]>('/api/warehouse/pallets/');
  },

  getAuditorDashboard(): Promise<AuditorDashboardResponse> {
    return request<AuditorDashboardResponse>('/api/warehouse/auditor/dashboard/');
  },

  getMovements(): Promise<StockMovement[]> {
    return request<StockMovement[]>('/api/warehouse/movements/');
  },

  getUsers(): Promise<User[]> {
    return request<User[]>('/api/users/');
  },

  createUser(payload: CreateUserPayload): Promise<User> {
    return request<User>('/api/users/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateUser(id: number, payload: UpdateUserPayload): Promise<User> {
    return request<User>(`/api/users/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  resetUserPassword(id: number, password: string): Promise<{ detail: string }> {
    return request<{ detail: string }>(`/api/users/${id}/reset-password/`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
  },

  deleteUser(id: number): Promise<void> {
    return request<void>(`/api/users/${id}/`, {
      method: 'DELETE',
    });
  },
};
