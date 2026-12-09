import type {
  AuthResponse,
  CreatedScooter,
  Ride,
  ScanResult,
  Scooter,
  UserProfile,
} from './types';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

const TOKEN_STORAGE_KEY = 'samokat_access_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const msg =
      typeof data === 'object' &&
      data !== null &&
      'message' in data &&
      typeof (data as { message: unknown }).message === 'string'
        ? (data as { message: string }).message
        : Array.isArray((data as { message?: unknown })?.message)
          ? (data as { message: string[] }).message.join(', ')
          : `So‘rov xatosi (${res.status})`;
    throw new ApiError(res.status, msg);
  }

  return data as T;
}

export const api = {
  login(email: string, password: string) {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  register(email: string, password: string, fullName?: string) {
    return request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        ...(fullName ? { fullName } : {}),
      }),
    });
  },

  getMe() {
    return request<UserProfile>('/auth/me');
  },

  topUpWallet(amount: number, mockCardNumber: string, mockCardPin: string) {
    return request<{ walletBalance: number }>('/auth/wallet/topup', {
      method: 'POST',
      body: JSON.stringify({ amount, mockCardNumber, mockCardPin }),
    });
  },

  getMapScooters(params?: {
    minBattery?: number;
    status?: string;
    lat?: number;
    lng?: number;
  }) {
    const qs = new URLSearchParams();
    if (params?.minBattery !== undefined) {
      qs.set('minBattery', String(params.minBattery));
    }
    if (params?.status) {
      qs.set('status', params.status);
    }
    if (params?.lat !== undefined && params?.lng !== undefined) {
      qs.set('lat', String(params.lat));
      qs.set('lng', String(params.lng));
    }
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<Scooter[]>(`/scooters/map${suffix}`);
  },

  getScooter(id: number) {
    return request<Scooter>(`/scooters/${id}`);
  },

  reserveScooter(id: number) {
    return request<Scooter>(`/scooters/${id}/reserve`, { method: 'POST' });
  },

  cancelReserveScooter(id: number) {
    return request<Scooter>(`/scooters/${id}/cancel-reserve`, {
      method: 'POST',
    });
  },

  scanByCode(code: string) {
    return request<ScanResult>('/scooters/scan-code', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
  },

  unlockScooter(scooterId: number, unlockCode: string) {
    return request<{ scooterId: number; authorized: boolean }>(
      '/scooters/unlock',
      {
        method: 'POST',
        body: JSON.stringify({ scooterId, unlockCode }),
      },
    );
  },

  startRide(
    scooterId: number,
    mockCardNumber: string,
    mockCardPin: string,
    unlockCode?: string,
  ) {
    return request<Ride>('/rides/start', {
      method: 'POST',
      body: JSON.stringify({
        scooterId,
        mockCardNumber,
        mockCardPin,
        ...(unlockCode ? { unlockCode } : {}),
      }),
    });
  },

  endRide(rideId: number, coords?: { latitude: number; longitude: number }) {
    return request<{ ride: Ride; walletBalance: number }>(
      `/rides/${rideId}/end`,
      {
        method: 'POST',
        body: JSON.stringify(coords ?? {}),
      },
    );
  },

  getActiveRide() {
    return request<{ ride: Ride | null }>('/rides/active');
  },

  getRideHistory() {
    return request<Ride[]>('/rides');
  },

  createScooter(payload: {
    name: string;
    serialNumber: string;
    model?: string;
    latitude?: number;
    longitude?: number;
    batteryPercent?: number;
    unlockFee?: number;
    pricePerMinute?: number;
  }) {
    return request<CreatedScooter>('/scooters', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

export function formatSom(value: number): string {
  return `${new Intl.NumberFormat('uz-UZ').format(value)} so‘m`;
}

export function formatDistance(meters?: number | null): string | null {
  if (meters === null || meters === undefined) return null;
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}
