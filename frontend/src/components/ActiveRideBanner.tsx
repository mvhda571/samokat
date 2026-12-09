import { useEffect, useState } from 'react';
import { Flag, Timer, Zap } from 'lucide-react';
import { formatSom } from '../api';
import type { Ride } from '../types';

const MAX_RIDE_SECONDS = 5 * 60;

interface ActiveRideBannerProps {
  ride: Ride;
  busy: boolean;
  onEndRide: (ride: Ride) => void;
}

export function ActiveRideBanner({
  ride,
  busy,
  onEndRide,
}: ActiveRideBannerProps) {
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    const update = () => {
      const diff = Math.max(
        1,
        Math.floor(
          (Date.now() - new Date(ride.startedAt).getTime()) / 1000,
        ),
      );
      setElapsedSec(Math.min(diff, MAX_RIDE_SECONDS));
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [ride.startedAt]);

  useEffect(() => {
    const remaining = Math.max(
      0,
      MAX_RIDE_SECONDS * 1000 -
        (Date.now() - new Date(ride.startedAt).getTime()),
    );
    const timer = setTimeout(() => onEndRide(ride), remaining);
    return () => clearTimeout(timer);
  }, [onEndRide, ride]);

  const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const secs = String(elapsedSec % 60).padStart(2, '0');
  const billableMins = Math.max(1, Math.ceil(elapsedSec / 60));
  const currentCost = ride.unlockFee + billableMins * ride.pricePerMinute;

  return (
    <div className="pointer-events-auto animate-sheet-up w-full sm:w-[440px] rounded-3xl bg-slate-900 text-white shadow-2xl border border-slate-700/80 p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400">
            <Zap className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Faol safar
              </span>
            </div>
            <p className="text-sm font-extrabold">
              {ride.scooterName}{' '}
              <span className="text-slate-400 font-semibold">
                ({ride.scooterSerialNumber})
              </span>
            </p>
          </div>
        </div>

        <div className="text-right">
          <div className="inline-flex items-center gap-1 font-mono text-lg font-black text-white">
            <Timer className="h-4 w-4 text-emerald-400" />
            {mins}:{secs}
          </div>
          <p className="text-xs font-bold text-emerald-400">
            ~{formatSom(currentCost)}
          </p>
          <p className="text-[10px] text-slate-400">5 daqiqada avtomatik Stop</p>
        </div>
      </div>

      <button
        type="button"
        disabled={busy}
        onClick={() => onEndRide(ride)}
        className="mt-3.5 w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-rose-500 hover:bg-rose-600 px-4 py-3 text-sm font-extrabold text-white shadow-lg shadow-rose-500/25 disabled:opacity-50 transition cursor-pointer"
      >
        <Flag className="h-4 w-4" />
        {busy ? 'Yakunlanmoqda...' : 'Stop va mock karta orqali to‘lash'}
      </button>
    </div>
  );
}
