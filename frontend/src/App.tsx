import { useCallback, useEffect, useState } from 'react';
import {
  BatteryCharging,
  CheckCircle2,
  Compass,
  Layers,
  LocateFixed,
  Menu,
  QrCode,
  RefreshCw,
  Sparkles,
  Wallet,
  Zap,
} from 'lucide-react';
import { api, ApiError, formatSom, getStoredToken, setStoredToken } from './api';
import { ActiveRideBanner } from './components/ActiveRideBanner';
import { ProfileDrawer } from './components/ProfileDrawer';
import { QrScannerModal } from './components/QrScannerModal';
import { ScooterBottomSheet } from './components/ScooterBottomSheet';
import { ScooterMap, type MapTheme } from './components/ScooterMap';
import type { Ride, Scooter, UserProfile } from './types';

type ToastState = {
  type: 'success' | 'error' | 'info';
  text: string;
} | null;

const TASHKENT_CENTER = { lat: 41.3111, lng: 69.2797 };

export default function App() {
  const [scooters, setScooters] = useState<Scooter[]>([]);
  const [selectedScooter, setSelectedScooter] = useState<Scooter | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeRide, setActiveRide] = useState<Ride | null>(null);
  const [rides, setRides] = useState<Ride[]>([]);

  const [highBatteryOnly, setHighBatteryOnly] = useState(false);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [mapTheme, setMapTheme] = useState<MapTheme>('street');
  const [layerMenuOpen, setLayerMenuOpen] = useState(false);
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [flyToTarget, setFlyToTarget] = useState<{
    lat: number;
    lng: number;
    zoom?: number;
    key: number;
  } | null>(null);

  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrScooter, setQrScooter] = useState<Scooter | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadingMap, setLoadingMap] = useState(true);
  const [toast, setToast] = useState<ToastState>(null);

  const showToast = useCallback(
    (type: 'success' | 'error' | 'info', text: string) => {
      setToast({ type, text });
    },
    [],
  );

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  const fetchScooters = useCallback(async () => {
    try {
      const origin = userLocation ?? TASHKENT_CENTER;
      const list = await api.getMapScooters({
        minBattery: highBatteryOnly ? 70 : undefined,
        status: availableOnly ? 'available' : undefined,
        lat: origin.lat,
        lng: origin.lng,
      });
      setScooters(list);
      setSelectedScooter((prev) =>
        prev ? (list.find((s) => s.id === prev.id) ?? null) : null,
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof ApiError
          ? err.message
          : 'Skuterlarni yuklab bo‘lmadi',
      );
    } finally {
      setLoadingMap(false);
    }
  }, [highBatteryOnly, availableOnly, userLocation, showToast]);

  const fetchUserContext = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setActiveRide(null);
      setRides([]);
      return;
    }
    try {
      const [me, active, history] = await Promise.all([
        api.getMe(),
        api.getActiveRide(),
        api.getRideHistory(),
      ]);
      setUser(me);
      setActiveRide(active.ride);
      setRides(history);
    } catch {
      setStoredToken(null);
      setUser(null);
      setActiveRide(null);
      setRides([]);
    }
  }, []);

  useEffect(() => {
    void fetchUserContext();
  }, [fetchUserContext]);

  useEffect(() => {
    void fetchScooters();
  }, [fetchScooters]);

  useEffect(() => {
    const timer = setInterval(() => {
      void fetchScooters();
    }, 15_000);
    return () => clearInterval(timer);
  }, [fetchScooters]);

  function flyTo(lat: number, lng: number, zoom = 15) {
    setFlyToTarget({ lat, lng, zoom, key: Date.now() });
  }

  function handleLocateMe() {
    if (!navigator.geolocation) {
      setUserLocation(TASHKENT_CENTER);
      flyTo(TASHKENT_CENTER.lat, TASHKENT_CENTER.lng, 14);
      showToast('info', 'Brauzer geolokatsiyani qo‘llamaydi, Toshkent markazi tanlandi');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(loc);
        flyTo(loc.lat, loc.lng, 15);
        showToast('success', 'Joylashuvingiz aniqlandi');
      },
      () => {
        setUserLocation(TASHKENT_CENTER);
        flyTo(TASHKENT_CENTER.lat, TASHKENT_CENTER.lng, 14);
        showToast('info', 'Geolokatsiya ruxsati berilmadi — Toshkent markazi ko‘rsatildi');
      },
      { enableHighAccuracy: true, timeout: 6000 },
    );
  }

  function handleFindNearest() {
    const candidates = scooters.filter(
      (s) => s.status === 'available' || s.reservedByMe,
    );
    if (candidates.length === 0) {
      showToast('info', 'Hozircha mos bo‘sh skuter topilmadi');
      return;
    }
    const nearest = [...candidates].sort(
      (a, b) => (a.distanceMeters ?? 999_999) - (b.distanceMeters ?? 999_999),
    )[0];
    setSelectedScooter(nearest);
    flyTo(nearest.latitude, nearest.longitude, 16);
  }

  async function handleReserve(scooter: Scooter) {
    if (!user) {
      setProfileOpen(true);
      showToast('info', 'Skuterni bron qilish uchun avval tizimga kiring');
      return;
    }
    setBusy(true);
    try {
      const updated = await api.reserveScooter(scooter.id);
      setSelectedScooter(updated);
      await fetchScooters();
      showToast('success', `${updated.name} 10 daqiqaga bron qilindi`);
    } catch (err) {
      showToast(
        'error',
        err instanceof ApiError ? err.message : 'Bron qilishda xatolik',
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleCancelReserve(scooter: Scooter) {
    setBusy(true);
    try {
      const updated = await api.cancelReserveScooter(scooter.id);
      setSelectedScooter(updated);
      await fetchScooters();
      showToast('info', 'Bron bekor qilindi');
    } catch (err) {
      showToast(
        'error',
        err instanceof ApiError ? err.message : 'Bronni bekor qilishda xatolik',
      );
    } finally {
      setBusy(false);
    }
  }

  function handleUnlockAndRide(scooter: Scooter) {
    if (!user) {
      setProfileOpen(true);
      showToast('info', 'Safarni boshlash uchun avval tizimga kiring');
      return;
    }
    setQrScooter(scooter);
    setQrModalOpen(true);
  }

  async function handleEndRide(ride: Ride) {
    setBusy(true);
    try {
      const res = await api.endRide(ride.id);
      setActiveRide(null);
      if (user && user.role === 'user') {
        setUser({ ...user, walletBalance: res.walletBalance });
      }
      await Promise.all([fetchScooters(), fetchUserContext()]);
      showToast(
        'success',
        `Safar yakunlandi! Masofa: ${res.ride.distanceKm} km • To‘lov: ${formatSom(res.ride.totalCost)}`,
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof ApiError ? err.message : 'Safarni yakunlashda xatolik',
      );
    } finally {
      setBusy(false);
    }
  }

  const availableCount = scooters.filter((s) => s.status === 'available').length;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-200">
      {/* Fullscreen Map */}
      <ScooterMap
        scooters={scooters}
        selectedScooterId={selectedScooter?.id ?? null}
        userLocation={userLocation}
        flyToTarget={flyToTarget}
        mapTheme={mapTheme}
        onSelectScooter={(scooter) => {
          setSelectedScooter(scooter);
          flyTo(scooter.latitude, scooter.longitude, 16);
        }}
      />

      {/* Top Floating Bar */}
      <header className="pointer-events-none absolute top-0 left-0 right-0 z-[1000] p-3 sm:p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          {/* Brand */}
          <div className="pointer-events-auto flex items-center gap-2.5 rounded-2xl bg-white/95 backdrop-blur-md px-3.5 py-2 shadow-lg border border-slate-200/80">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
              <Zap className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-sm font-black tracking-tight text-slate-900 leading-none">
                Samokat Go
              </h1>
              <p className="text-[11px] font-semibold text-emerald-600 mt-0.5">
                {loadingMap
                  ? 'Yuklanmoqda...'
                  : `${availableCount} ta bo‘sh skuter`}
              </p>
            </div>
          </div>

          {/* Right User / Wallet Controls */}
          <div className="pointer-events-auto flex items-center gap-2">
            {user && (
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-2xl bg-white/95 backdrop-blur-md px-3.5 py-2.5 text-xs font-extrabold text-slate-800 shadow-lg border border-slate-200/80 hover:bg-slate-50 cursor-pointer"
              >
                <Wallet className="h-4 w-4 text-emerald-600" />
                {user.role === 'admin'
                  ? 'Admin'
                  : formatSom(user.walletBalance)}
              </button>
            )}

            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-white shadow-lg hover:bg-slate-800 transition cursor-pointer"
            >
              <Menu className="h-4 w-4" />
              <span>{user ? 'Kabinet' : 'Kirish'}</span>
            </button>
          </div>
        </div>

        {/* Filter Chips */}
        <div className="pointer-events-auto flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setHighBatteryOnly(false);
              setAvailableOnly(false);
            }}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold shadow-md border transition cursor-pointer ${
              !highBatteryOnly && !availableOnly
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white/95 text-slate-700 border-slate-200 hover:bg-white'
            }`}
          >
            Barchasi ({scooters.length})
          </button>

          <button
            type="button"
            onClick={() => setHighBatteryOnly((v) => !v)}
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold shadow-md border transition cursor-pointer ${
              highBatteryOnly
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white/95 text-slate-700 border-slate-200 hover:bg-white'
            }`}
          >
            <BatteryCharging className="h-3.5 w-3.5" />
            Zaryadi 70%+
          </button>

          <button
            type="button"
            onClick={() => setAvailableOnly((v) => !v)}
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold shadow-md border transition cursor-pointer ${
              availableOnly
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white/95 text-slate-700 border-slate-200 hover:bg-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Faqat bo‘sh
          </button>

          <button
            type="button"
            onClick={handleFindNearest}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-bold text-blue-700 shadow-md border border-blue-200 hover:bg-blue-50 transition cursor-pointer"
          >
            <Compass className="h-3.5 w-3.5" />
            Eng yaqin skuter
          </button>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="pointer-events-none fixed top-28 left-1/2 -translate-x-1/2 z-[1400] w-[92%] max-w-md">
          <div
            className={`flex items-center gap-2.5 rounded-2xl px-4 py-3 text-xs font-bold shadow-2xl border ${
              toast.type === 'success'
                ? 'bg-emerald-600 text-white border-emerald-500'
                : toast.type === 'error'
                  ? 'bg-rose-600 text-white border-rose-500'
                  : 'bg-slate-900 text-white border-slate-700'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      {/* Right Floating Map Controls */}
      <div className="pointer-events-auto absolute right-3 sm:right-4 bottom-28 sm:bottom-10 z-[1000] flex flex-col items-end gap-2">
        {layerMenuOpen && (
          <div className="mb-1 rounded-2xl bg-white/95 backdrop-blur-md p-1.5 shadow-xl border border-slate-200 flex flex-col gap-1 min-w-[140px]">
            {(
              [
                ['street', 'Ko‘cha xaritasi'],
                ['osm', 'OpenStreetMap'],
                ['satellite', 'Sun’iy yo‘ldosh'],
                ['dark', 'Tungi rejim'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setMapTheme(key);
                  setLayerMenuOpen(false);
                }}
                className={`rounded-xl px-3 py-1.5 text-left text-xs font-bold transition cursor-pointer ${
                  mapTheme === key
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setLayerMenuOpen((v) => !v)}
          title="Xarita turini tanlash"
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/95 backdrop-blur-md text-slate-700 shadow-lg border border-slate-200 hover:bg-slate-50 transition cursor-pointer"
        >
          <Layers className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => void fetchScooters()}
          title="Xaritani yangilash"
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/95 backdrop-blur-md text-slate-700 shadow-lg border border-slate-200 hover:bg-slate-50 transition cursor-pointer"
        >
          <RefreshCw className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={handleLocateMe}
          title="Mening joylashuvim"
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/95 backdrop-blur-md text-blue-600 shadow-lg border border-slate-200 hover:bg-blue-50 transition cursor-pointer"
        >
          <LocateFixed className="h-5 w-5" />
        </button>
      </div>

      {/* Bottom Interactive Area */}
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-[1050] flex justify-center sm:p-5">
        {activeRide ? (
          <div className="w-full sm:w-auto p-3 sm:p-0 flex justify-center">
            <ActiveRideBanner
              ride={activeRide}
              busy={busy}
              onEndRide={handleEndRide}
            />
          </div>
        ) : selectedScooter ? (
          <ScooterBottomSheet
            scooter={selectedScooter}
            busy={busy}
            hasActiveRide={Boolean(activeRide)}
            onClose={() => setSelectedScooter(null)}
            onReserve={handleReserve}
            onCancelReserve={handleCancelReserve}
            onUnlockAndRide={handleUnlockAndRide}
          />
        ) : (
          <div className="pointer-events-auto pb-5 px-4">
            <button
              type="button"
              onClick={() => {
                setQrScooter(null);
                setQrModalOpen(true);
              }}
              className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-4 text-sm font-extrabold text-white shadow-2xl shadow-emerald-600/35 hover:from-emerald-600 hover:to-teal-700 active:scale-95 transition cursor-pointer"
            >
              <QrCode className="h-5 w-5" />
              QR Skanerlash / Raqam kiritish
            </button>
          </div>
        )}
      </div>

      {/* QR Scanner Modal */}
      <QrScannerModal
        open={qrModalOpen}
        initialScooter={qrScooter}
        nearbyScooters={scooters}
        isAuthenticated={Boolean(user)}
        onRequireAuth={() => {
          setQrModalOpen(false);
          setProfileOpen(true);
          showToast('info', 'Skuterni ochish uchun avval tizimga kiring');
        }}
        onClose={() => setQrModalOpen(false)}
        onRideStarted={async () => {
          setSelectedScooter(null);
          await Promise.all([fetchScooters(), fetchUserContext()]);
          showToast('success', 'Skuter ochildi! Xavfsiz safar tilaymiz');
        }}
      />

      {/* Profile / Wallet / History Drawer */}
      <ProfileDrawer
        open={profileOpen}
        user={user}
        rides={rides}
        onClose={() => setProfileOpen(false)}
        onAuthSuccess={async (token) => {
          setStoredToken(token);
          await Promise.all([fetchUserContext(), fetchScooters()]);
          showToast('success', 'Xush kelibsiz! Tizimga muvaffaqiyatli kirdingiz');
        }}
        onLogout={() => {
          setStoredToken(null);
          setUser(null);
          setActiveRide(null);
          setRides([]);
          void fetchScooters();
          showToast('info', 'Tizimdan chiqdingiz');
        }}
        onWalletUpdated={(newBalance) => {
          if (user) {
            setUser({ ...user, walletBalance: newBalance });
          }
          showToast('success', `Balans yangilandi: ${formatSom(newBalance)}`);
        }}
        onScooterCreated={async () => {
          await fetchScooters();
          showToast('success', 'Yangi skuter xaritaga qo‘shildi');
        }}
      />
    </div>
  );
}
