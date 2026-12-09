import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  QrCode,
  ScanLine,
  Sparkles,
  X,
} from 'lucide-react';
import { api, ApiError } from '../api';
import type { ScanResult, Scooter } from '../types';

interface QrScannerModalProps {
  open: boolean;
  initialScooter: Scooter | null;
  nearbyScooters: Scooter[];
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onClose: () => void;
  onRideStarted: () => Promise<void>;
}

export function QrScannerModal({
  open,
  initialScooter,
  nearbyScooters,
  isAuthenticated,
  onRequireAuth,
  onClose,
  onRideStarted,
}: QrScannerModalProps) {
  const [codeInput, setCodeInput] = useState('');
  const [mockCardNumber, setMockCardNumber] = useState('4242424242424242');
  const [mockCardPin, setMockCardPin] = useState('');
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setScanResult(null);
      setError(null);
      setMockCardNumber('4242424242424242');
      setMockCardPin('');
      return;
    }
    if (initialScooter) {
      setCodeInput(initialScooter.serialNumber);
    } else {
      setCodeInput('');
    }
    setScanResult(null);
    setError(null);
  }, [open, initialScooter]);

  useEffect(() => {
    if (!scanResult) {
      setSecondsLeft(0);
      return;
    }
    const update = () => {
      const left = Math.max(
        0,
        Math.floor(
          (new Date(scanResult.expiresAt).getTime() - Date.now()) / 1000,
        ),
      );
      setSecondsLeft(left);
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [scanResult]);

  if (!open) return null;

  async function handleScan(targetCode?: string) {
    const code = (targetCode ?? codeInput).trim();
    if (!code) {
      setError('Skuter serial raqami (masalan, SC-1001) yoki ID kiriting');
      return;
    }
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.scanByCode(code);
      setScanResult(res);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'QR kodni tekshirib bo‘lmadi',
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleUnlockAndStart() {
    if (!scanResult) return;
    setLoading(true);
    setError(null);
    try {
      await api.startRide(
        scanResult.scooterId,
        mockCardNumber,
        mockCardPin,
        scanResult.unlockCode,
      );
      await onRideStarted();
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Skuterni ochishda xatolik',
      );
    } finally {
      setLoading(false);
    }
  }

  const quickChips = nearbyScooters
    .filter((s) => s.status === 'available' || s.reservedByMe)
    .slice(0, 4);

  return (
    <div className="fixed inset-0 z-[1200] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4">
      <div className="animate-sheet-up w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                QR Skanerlash va Ochish
              </h3>
              <p className="text-xs text-slate-500">
                Skuter raqami yoki QR token orqali 6 xonali kod oling
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Simulated Camera Frame */}
          {!scanResult ? (
            <>
              <div className="relative h-44 rounded-2xl bg-slate-900 overflow-hidden flex flex-col items-center justify-center text-white border border-slate-800">
                <div className="relative h-28 w-28 rounded-2xl border-2 border-emerald-400/80 flex items-center justify-center">
                  <ScanLine className="h-12 w-12 text-emerald-400/70" />
                  <div className="animate-scan-line absolute left-1 right-1 h-0.5 bg-emerald-400 shadow-[0_0_12px_#34d399]" />
                </div>
                <p className="mt-2.5 text-xs text-slate-300 font-medium">
                  Skuter rulidagi QR kodni yoki raqamni kiriting
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Skuter serial raqami / ID / QR token
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    placeholder="Masalan: SC-1001 yoki 1"
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleScan()}
                    className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? '...' : 'Tekshirish'}
                  </button>
                </div>
              </div>

              {quickChips.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-2 inline-flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                    Tez tanlash (simulyatsiya):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {quickChips.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setCodeInput(s.serialNumber);
                          handleScan(s.serialNumber);
                        }}
                        className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-700 transition cursor-pointer"
                      >
                        {s.serialNumber} • {s.batteryPercent}%
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-center">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                  <KeyRound className="h-3.5 w-3.5" />
                  Bir martalik ochish kodi tayyor
                </div>
                <p className="mt-2 text-xs font-semibold text-slate-600">
                  {scanResult.scooterName ?? `Samokat #${scanResult.scooterId}`}{' '}
                  {scanResult.serialNumber
                    ? `(${scanResult.serialNumber})`
                    : ''}
                </p>
                <div className="mt-2 font-mono text-4xl font-black tracking-[0.22em] text-slate-900">
                  {scanResult.unlockCode}
                </div>
                <p className="mt-2 text-xs font-semibold text-emerald-700">
                  Amal qilish muddati: {secondsLeft} soniya
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Mock karta raqami (16 xonali)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={16}
                  value={mockCardNumber}
                  onChange={(event) =>
                    setMockCardNumber(
                      event.target.value.replace(/\D/g, '').slice(0, 16),
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm font-semibold tracking-widest text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  aria-label="Mock karta raqami"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Faqat demo Visa: 4242 4242 4242 4242 · PIN: 1234. Haqiqiy
                  karta ishlatilmaydi; DB’da faqat oxirgi 4 raqam saqlanadi.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Demo Visa PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={4}
                  value={mockCardPin}
                  onChange={(event) =>
                    setMockCardPin(
                      event.target.value.replace(/\D/g, '').slice(0, 4),
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm font-semibold tracking-widest text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  aria-label="Mock Visa PIN"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setScanResult(null)}
                  className="flex-1 rounded-2xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Qayta skanerlash
                </button>
                <button
                  type="button"
                  disabled={loading || secondsLeft === 0}
                  onClick={handleUnlockAndStart}
                  className="flex-[1.6] inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-3 text-sm font-extrabold text-white shadow-lg shadow-emerald-500/30 hover:from-emerald-600 hover:to-teal-700 disabled:opacity-50 cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {loading ? 'Ochilmoqda...' : 'Ochish va Safarni boshlash'}
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
