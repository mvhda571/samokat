import { useEffect, useState } from 'react';
import {
  BatteryCharging,
  Clock,
  MapPin,
  Navigation,
  QrCode,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import { formatDistance, formatSom } from '../api';
import type { Scooter } from '../types';

interface ScooterBottomSheetProps {
  scooter: Scooter;
  busy: boolean;
  hasActiveRide: boolean;
  onClose: () => void;
  onReserve: (scooter: Scooter) => void;
  onCancelReserve: (scooter: Scooter) => void;
  onUnlockAndRide: (scooter: Scooter) => void;
}

export function ScooterBottomSheet({
  scooter,
  busy,
  hasActiveRide,
  onClose,
  onReserve,
  onCancelReserve,
  onUnlockAndRide,
}: ScooterBottomSheetProps) {
  const [reserveLeftSec, setReserveLeftSec] = useState<number>(0);

  useEffect(() => {
    if (!scooter.reservedUntil || !scooter.reservedByMe) {
      setReserveLeftSec(0);
      return;
    }
    const update = () => {
      const diff = Math.max(
        0,
        Math.floor(
          (new Date(scooter.reservedUntil!).getTime() - Date.now()) / 1000,
        ),
      );
      setReserveLeftSec(diff);
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [scooter.reservedUntil, scooter.reservedByMe]);

  const batteryColor =
    scooter.batteryPercent >= 70
      ? 'bg-emerald-500'
      : scooter.batteryPercent >= 35
        ? 'bg-amber-500'
        : 'bg-rose-500';

  const statusMeta = scooter.reservedByMe
    ? {
        label: 'Siz bron qilgansiz',
        badge: 'bg-blue-50 text-blue-700 border-blue-200',
      }
    : scooter.status === 'available'
      ? {
          label: 'Bo‘sh • Tayyor',
          badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        }
      : scooter.status === 'reserved'
        ? {
            label: 'Band qilingan',
            badge: 'bg-amber-50 text-amber-700 border-amber-200',
          }
        : {
            label: 'Safarda',
            badge: 'bg-slate-100 text-slate-600 border-slate-200',
          };

  const canInteract =
    !hasActiveRide &&
    (scooter.status === 'available' || scooter.reservedByMe);

  const distLabel = formatDistance(scooter.distanceMeters);
  const mins = Math.floor(reserveLeftSec / 60);
  const secs = String(reserveLeftSec % 60).padStart(2, '0');

  return (
    <div className="pointer-events-auto animate-sheet-up w-full sm:w-[410px] rounded-t-3xl sm:rounded-3xl bg-white/95 backdrop-blur-xl shadow-2xl border border-slate-200/80 p-5 text-slate-900">
      <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-200 sm:hidden" />

      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white tracking-wide">
              {scooter.serialNumber}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badge}`}
            >
              {statusMeta.label}
            </span>
          </div>
          <h2 className="mt-2 text-lg font-extrabold text-slate-900 leading-tight">
            {scooter.name}
          </h2>
          <p className="text-xs font-medium text-slate-500 mt-0.5">
            Model: {scooter.model}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Yopish"
          className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Battery + Range */}
      <div className="mt-4 rounded-2xl bg-slate-50 border border-slate-100 p-3.5">
        <div className="flex items-center justify-between text-sm">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
            <BatteryCharging className="h-4 w-4 text-emerald-600" />
            Batareya quvvati
          </span>
          <span className="font-extrabold text-slate-900">
            {scooter.batteryPercent}%{' '}
            <span className="font-medium text-slate-500 text-xs">
              (~{scooter.estimatedRangeKm} km)
            </span>
          </span>
        </div>
        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className={`h-full rounded-full transition-all duration-500 ${batteryColor}`}
            style={{ width: `${scooter.batteryPercent}%` }}
          />
        </div>
      </div>

      {/* Pricing & Distance Grid */}
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl bg-slate-50 border border-slate-100 p-2.5">
          <p className="text-[11px] font-medium text-slate-500">Boshlash</p>
          <p className="mt-0.5 text-xs font-extrabold text-slate-900">
            {formatSom(scooter.unlockFee)}
          </p>
        </div>
        <div className="rounded-2xl bg-slate-50 border border-slate-100 p-2.5">
          <p className="text-[11px] font-medium text-slate-500">Daqiqasi</p>
          <p className="mt-0.5 text-xs font-extrabold text-slate-900">
            {formatSom(scooter.pricePerMinute)}
          </p>
        </div>
        <div className="rounded-2xl bg-slate-50 border border-slate-100 p-2.5">
          <p className="text-[11px] font-medium text-slate-500">Masofa</p>
          <p className="mt-0.5 text-xs font-extrabold text-slate-900 inline-flex items-center justify-center gap-1">
            {distLabel ? (
              <>
                <Navigation className="h-3 w-3 text-blue-600" />
                {distLabel}
              </>
            ) : (
              <>
                <MapPin className="h-3 w-3 text-slate-400" />
                Toshkent
              </>
            )}
          </p>
        </div>
      </div>

      {scooter.reservedByMe && reserveLeftSec > 0 && (
        <div className="mt-3 flex items-center justify-between rounded-2xl bg-blue-50 border border-blue-200 px-3.5 py-2.5 text-xs text-blue-800">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Clock className="h-4 w-4 text-blue-600" />
            Bron muddati tugashigacha
          </span>
          <span className="font-mono font-extrabold text-sm">
            {mins}:{secs}
          </span>
        </div>
      )}

      {/* Actions */}
      <div className="mt-4 flex items-center gap-2.5">
        {scooter.reservedByMe ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => onCancelReserve(scooter)}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-3.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4" />
            Bekor qilish
          </button>
        ) : (
          <button
            type="button"
            disabled={busy || scooter.status !== 'available' || hasActiveRide}
            onClick={() => onReserve(scooter)}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-100 px-4 py-3.5 text-sm font-bold text-slate-800 hover:bg-slate-200 disabled:opacity-45 disabled:cursor-not-allowed transition cursor-pointer"
          >
            <Clock className="h-4 w-4" />
            Bron qilish
          </button>
        )}

        <button
          type="button"
          disabled={busy || !canInteract}
          onClick={() => onUnlockAndRide(scooter)}
          className="flex-[1.35] inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-emerald-500/30 hover:from-emerald-600 hover:to-teal-700 disabled:opacity-45 disabled:cursor-not-allowed transition cursor-pointer"
        >
          {scooter.reservedByMe ? (
            <Zap className="h-4 w-4" />
          ) : (
            <QrCode className="h-4 w-4" />
          )}
          Safarni boshlash
        </button>
      </div>

      {hasActiveRide && (
        <p className="mt-2.5 text-center text-xs font-medium text-amber-600">
          Sizda hozirda faol safar bor. Yangi skuter olish uchun avval safarni yakunlang.
        </p>
      )}
    </div>
  );
}
