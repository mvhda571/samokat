import { useState } from 'react';
import {
  Clock,
  History,
  LogOut,
  PlusCircle,
  Shield,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { api, ApiError, formatSom } from '../api';
import type { CreatedScooter, Ride, UserProfile } from '../types';

interface ProfileDrawerProps {
  open: boolean;
  user: UserProfile | null;
  rides: Ride[];
  onClose: () => void;
  onAuthSuccess: (token: string) => Promise<void>;
  onLogout: () => void;
  onWalletUpdated: (newBalance: number) => void;
  onScooterCreated: () => Promise<void>;
}

export function ProfileDrawer({
  open,
  user,
  rides,
  onClose,
  onAuthSuccess,
  onLogout,
  onWalletUpdated,
  onScooterCreated,
}: ProfileDrawerProps) {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [mockCardNumber, setMockCardNumber] = useState('');
  const [mockCardPin, setMockCardPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [panelTab, setPanelTab] = useState<'wallet' | 'history' | 'admin'>(
    'wallet',
  );

  // Admin create scooter form state
  const [newName, setNewName] = useState('Samokat Pro #16');
  const [newSerial, setNewSerial] = useState('SC-1016');
  const [newModel, setNewModel] = useState('Ninebot Max G2');
  const [newLat, setNewLat] = useState('41.3120');
  const [newLng, setNewLng] = useState('69.2815');
  const [newBattery, setNewBattery] = useState('95');
  const [createdScooter, setCreatedScooter] = useState<CreatedScooter | null>(
    null,
  );

  if (!open) return null;

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res =
        authTab === 'login'
          ? await api.login(email, password)
          : await api.register(email, password, fullName || undefined);
      await onAuthSuccess(res.accessToken);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Kirishda xatolik yuz berdi',
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDemoRider() {
    setBusy(true);
    setError(null);
    const demoEmail = `rider.${Math.floor(1000 + Math.random() * 9000)}@samokat.uz`;
    const demoPass = 'SamokatDemoPass2026!';
    try {
      const res = await api.register(demoEmail, demoPass, 'Demo Foydalanuvchi');
      await onAuthSuccess(res.accessToken);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Demo kirishda xatolik');
    } finally {
      setBusy(false);
    }
  }

  async function handleTopUp(amount: number) {
    setBusy(true);
    setError(null);
    try {
      const res = await api.topUpWallet(amount, mockCardNumber, mockCardPin);
      onWalletUpdated(res.walletBalance);
      setMockCardPin('');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Balans to‘ldirishda xato',
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateScooter(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const created = await api.createScooter({
        name: newName,
        serialNumber: newSerial,
        model: newModel,
        latitude: Number(newLat),
        longitude: Number(newLng),
        batteryPercent: Number(newBattery),
      });
      setCreatedScooter(created);
      await onScooterCreated();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Skuter qo‘shishda xato',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[1300] flex justify-end bg-slate-950/60 backdrop-blur-sm">
      <div className="h-full w-full max-w-md bg-white shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                {user ? user.fullName || user.email : 'Shaxsiy kabinet'}
              </h2>
              <p className="text-xs text-slate-500">
                {user ? user.email : 'Kirish yoki ro‘yxatdan o‘tish'}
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

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {!user ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 rounded-2xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login');
                    setError(null);
                  }}
                  className={`rounded-xl py-2 text-sm font-bold transition cursor-pointer ${
                    authTab === 'login'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  Kirish
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('register');
                    setError(null);
                  }}
                  className={`rounded-xl py-2 text-sm font-bold transition cursor-pointer ${
                    authTab === 'register'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  Ro‘yxatdan o‘tish
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-3">
                {authTab === 'register' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Ismingiz
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Azizbek Karimov"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@example.com"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Parol {authTab === 'register' && '(kamida 12 ta belgi)'}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={authTab === 'register' ? 12 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-2xl bg-emerald-600 hover:bg-emerald-700 py-3 text-sm font-extrabold text-white shadow-lg shadow-emerald-600/20 disabled:opacity-50 transition cursor-pointer"
                >
                  {busy
                    ? 'Kuting...'
                    : authTab === 'login'
                      ? 'Kirish'
                      : '                      Akkaunt yaratish (+5,000 so‘m bonus)'}
                </button>
              </form>

              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-2 text-slate-400 font-semibold">
                    yoki tez sinov
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleDemoRider}
                className="w-full rounded-2xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 py-3 text-sm font-bold text-emerald-800 transition cursor-pointer"
              >
                Bir bosishda Demo Akkaunt ochish (5,000 so‘m bilan)
              </button>
            </div>
          ) : (
            <>
              <div className="flex gap-1.5 rounded-2xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setPanelTab('wallet')}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold cursor-pointer ${
                    panelTab === 'wallet'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  <Wallet className="h-3.5 w-3.5" />
                  Hamyon
                </button>
                <button
                  type="button"
                  onClick={() => setPanelTab('history')}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold cursor-pointer ${
                    panelTab === 'history'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  <History className="h-3.5 w-3.5" />
                  Safarlar ({rides.length})
                </button>
                {user.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => setPanelTab('admin')}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold cursor-pointer ${
                      panelTab === 'admin'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500'
                    }`}
                  >
                    <Shield className="h-3.5 w-3.5" />
                    Admin
                  </button>
                )}
              </div>

              {panelTab === 'wallet' && (
                <div className="space-y-4">
                  <div className="rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 p-5 text-white shadow-xl">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Mock karta / test balansi
                    </p>
                    <p className="mt-1 text-3xl font-black">
                      {user.role === 'admin'
                        ? 'Admin Rejimi'
                        : formatSom(user.walletBalance)}
                    </p>
                    <p className="mt-2 text-xs text-slate-300">
                      {user.role === 'admin'
                        ? 'Administrator skuter qo‘shishi va boshqarishi mumkin.'
                        : 'Safar mock to‘lovi test balansidan yechiladi; haqiqiy karta ishlatilmaydi.'}
                    </p>
                  </div>

                  {user.role === 'user' && (
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                        Mock Visa orqali test balansini to‘ldirish
                      </p>
                      <p className="mb-2 text-[11px] text-slate-500">
                        Demo karta: 4242 4242 4242 4242 · PIN: 1234. Boshqa
                        karta ma’lumoti xato deb belgilanadi.
                      </p>
                      <div className="mb-2 grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          maxLength={16}
                          value={mockCardNumber}
                          onChange={(event) =>
                            setMockCardNumber(
                              event.target.value
                                .replace(/\D/g, '')
                                .slice(0, 16),
                            )
                          }
                          placeholder="16 xonali karta"
                          aria-label="Mock Visa raqami"
                          className="min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono"
                        />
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
                          placeholder="PIN"
                          aria-label="Mock Visa PIN"
                          className="min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {[10_000, 25_000, 50_000].map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            disabled={busy}
                            onClick={() => handleTopUp(amt)}
                            className="inline-flex items-center justify-center gap-1 rounded-2xl border border-slate-200 bg-slate-50 hover:border-emerald-400 hover:bg-emerald-50 py-3 text-xs font-extrabold text-slate-800 transition cursor-pointer"
                          >
                            <PlusCircle className="h-3.5 w-3.5 text-emerald-600" />
                            {(amt / 1000).toFixed(0)}k
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {panelTab === 'history' && (
                <div className="space-y-2.5">
                  {rides.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center">
                      <Clock className="mx-auto h-8 w-8 text-slate-300" />
                      <p className="mt-2 text-sm font-bold text-slate-600">
                        Hali safarlar yo‘q
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Xaritadan skuter tanlab ilk safaringizni boshlang!
                      </p>
                    </div>
                  ) : (
                    rides.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-extrabold text-slate-900">
                            {r.scooterName}
                          </span>
                          <span className="text-sm font-extrabold text-emerald-600">
                            {formatSom(r.totalCost)}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                          <span>
                            {r.scooterSerialNumber} • {r.distanceKm} km •{' '}
                            {Math.max(1, Math.ceil(r.durationSeconds / 60))} daq
                            {r.mockCardLastFour
                              ? ` • Mock karta •••• ${r.mockCardLastFour}`
                              : ''}
                          </span>
                          <span>
                            {new Date(r.startedAt).toLocaleTimeString('uz-UZ', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {panelTab === 'admin' && user.role === 'admin' && (
                <form onSubmit={handleCreateScooter} className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Yangi skuter qo‘shish (POST /scooters)
                  </p>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Nomi"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={newSerial}
                      onChange={(e) => setNewSerial(e.target.value)}
                      placeholder="Serial (SC-1016)"
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={newModel}
                      onChange={(e) => setNewModel(e.target.value)}
                      placeholder="Model"
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      step="any"
                      value={newLat}
                      onChange={(e) => setNewLat(e.target.value)}
                      placeholder="Lat"
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      step="any"
                      value={newLng}
                      onChange={(e) => setNewLng(e.target.value)}
                      placeholder="Lng"
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      value={newBattery}
                      onChange={(e) => setNewBattery(e.target.value)}
                      placeholder="Batareya %"
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full rounded-2xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    Skuterni yaratish va QR olish
                  </button>

                  {createdScooter && (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-center">
                      <img
                        src={createdScooter.qrCode}
                        alt="QR code"
                        className="mx-auto h-32 w-32 rounded-xl bg-white p-1"
                      />
                      <p className="mt-2 text-xs font-bold text-slate-800">
                        {createdScooter.serialNumber} yaratildi!
                      </p>
                      <p className="mt-1 break-all font-mono text-[10px] text-slate-500">
                        {createdScooter.qrToken}
                      </p>
                    </div>
                  )}
                </form>
              )}
            </>
          )}

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}
        </div>

        {user && (
          <div className="border-t border-slate-100 p-4">
            <button
              type="button"
              onClick={onLogout}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 py-2.5 text-sm font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Chiqish
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
