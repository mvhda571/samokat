export type ScooterStatus = 'available' | 'reserved' | 'in_use' | 'maintenance';

export interface Scooter {
  id: number;
  name: string;
  serialNumber: string;
  model: string;
  latitude: number;
  longitude: number;
  batteryPercent: number;
  estimatedRangeKm: number;
  status: ScooterStatus;
  unlockFee: number;
  pricePerMinute: number;
  reservedUntil: string | null;
  reservedByMe: boolean;
  distanceMeters?: number | null;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string | null;
  role: 'admin' | 'user';
  walletBalance: number;
  createdAt: string | null;
}

export interface AuthResponse {
  id: string;
  email: string;
  fullName?: string | null;
  walletBalance?: number;
  accessToken: string;
  expiresIn: number;
}

export interface ScanResult {
  scooterId: number;
  scooterName?: string;
  serialNumber?: string;
  unlockCode: string;
  expiresAt: string;
}

export interface Ride {
  id: number;
  userId: string;
  scooterId: number;
  scooterName: string;
  scooterSerialNumber: string;
  scooterModel: string;
  status: 'active' | 'completed';
  startedAt: string;
  endedAt: string | null;
  startLat: number;
  startLng: number;
  endLat: number | null;
  endLng: number | null;
  distanceKm: number;
  durationSeconds: number;
  unlockFee: number;
  pricePerMinute: number;
  totalCost: number;
  mockCardLastFour: string | null;
}

export interface CreatedScooter extends Scooter {
  qrToken: string;
  qrCode: string;
}
