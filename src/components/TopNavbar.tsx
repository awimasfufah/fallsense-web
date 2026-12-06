import React, { useState, useEffect, useRef } from 'react';
import { FallSenseLogo } from './FallSenseLogo';
import {
  Search,
  Bell,
  LogOut,
  Settings as SettingsIcon,
  Calendar,
  X,
  User,
  Activity,
  Heart,
  ArrowRight,
  CheckCheck,
} from 'lucide-react';
import { ActiveNav, Patient, UserProfile, NotificationItem } from '../types';
import { getIndonesianDate, getIndonesianTime } from '../utils/date';

interface TopNavbarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  unreadCount: number;
  onNavigate: (nav: ActiveNav) => void;
  currentUser: UserProfile;
  onLogout: () => void;
  patients: Patient[];
  onSelectPatient: (id: string) => void;
  notifications?: NotificationItem[];
  onConfirmAllNotifications?: () => void;
  onMarkAllAsRead?: () => void;
  onMarkAsRead?: (id: string) => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  searchQuery,
  onSearchChange,
  unreadCount,
  onNavigate,
  currentUser,
  onLogout,
  patients,
  onSelectPatient,
  notifications = [],
  onConfirmAllNotifications,
  onMarkAllAsRead,
  onMarkAsRead,
}) => {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [now, setNow] = useState(new Date());

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const notifContainerRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Live ticking clock
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Handle click outside to close search and menus dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setShowSearchDropdown(false);
      }
      if (
        notifContainerRef.current &&
        !notifContainerRef.current.contains(e.target as Node)
      ) {
        setShowNotifMenu(false);
      }
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentDateStr = getIndonesianDate(now);
  const currentTimeStr = getIndonesianTime(now);
  const unconfirmedCount = notifications.filter((n) => !n.isConfirmed).length;

  // Filter matching patients based on search
  const cleanQuery = searchQuery.trim().toLowerCase();
  const matchedPatients = cleanQuery
    ? patients.filter(
        (p) =>
          p.name.toLowerCase().includes(cleanQuery) ||
          p.id.toLowerCase().includes(cleanQuery) ||
          (p.device ? p.device.toLowerCase().includes(cleanQuery) : false)
      )
    : [];

  const handleSelectSearchResult = (patientId: string) => {
    onSelectPatient(patientId);
    setShowSearchDropdown(false);
    setMobileSearchOpen(false);
    onNavigate('dashboard');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && matchedPatients.length > 0) {
      handleSelectSearchResult(matchedPatients[0].id);
    } else if (e.key === 'Escape') {
      setShowSearchDropdown(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-gradient-to-r from-[#0284c7] via-[#0ea5e9] to-[#38bdf8] text-white px-3 sm:px-4 md:px-6 py-2 sm:py-2.5 flex items-center justify-between shadow-md border-b border-sky-300/30">
      {/* Brand Zone */}
      <div
        className="flex items-center gap-2 sm:gap-3 cursor-pointer select-none shrink-0"
        onClick={() => onNavigate('dashboard')}
      >
        <FallSenseLogo size="sm" showText={false} variant="circle" />
        <div className="flex flex-col">
          <span className="text-base sm:text-xl md:text-2xl font-bold tracking-tight text-white leading-none">
            FallSense
          </span>
          <span className="text-[10px] sm:text-[11px] text-white/80 font-normal tracking-wide mt-0.5 hidden min-[440px]:inline">
            Sistem Deteksi Jatuh Lansia
          </span>
        </div>
      </div>

      {/* Middle Zone: Active Search Bar with Live Autocomplete */}
      <div
        ref={searchContainerRef}
        className="flex-1 max-w-md mx-4 relative hidden sm:block"
      >
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/60 pointer-events-none" />
          <input
            type="text"
            placeholder="Cari pasien .........."
            value={searchQuery}
            onFocus={() => {
              if (searchQuery.trim()) setShowSearchDropdown(true);
            }}
            onChange={(e) => {
              onSearchChange(e.target.value);
              setShowSearchDropdown(e.target.value.trim().length > 0);
            }}
            onKeyDown={handleKeyDown}
            className="w-full bg-white/20 hover:bg-white/25 focus:bg-white/30 text-white placeholder-white/65 text-xs md:text-sm rounded-full py-1.5 pl-10 pr-9 outline-none transition-colors border border-transparent focus:border-white/30"
          />
          {searchQuery && (
            <button
              onClick={() => {
                onSearchChange('');
                setShowSearchDropdown(false);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/60 hover:text-white p-0.5 rounded-full hover:bg-white/10"
              title="Hapus pencarian"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Live Search Results Dropdown */}
        {showSearchDropdown && cleanQuery && (
          <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden text-slate-800 z-50 animate-in fade-in zoom-in-95">
            <div className="p-3 bg-slate-100/80 border-b border-slate-200 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700">
                Hasil Pencarian Pasien ({matchedPatients.length})
              </span>
              <span className="text-[11px] text-slate-500 font-mono">
                Kata kunci: &ldquo;{cleanQuery}&rdquo;
              </span>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
              {matchedPatients.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  <User className="w-7 h-7 text-slate-300 mx-auto mb-1.5" />
                  <p className="font-semibold text-slate-700">Pasien tidak ditemukan</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Coba kata kunci nama atau nomor ID pasien (cth: ID-001).
                  </p>
                </div>
              ) : (
                matchedPatients.map((p) => {
                  const isAlert = p.status === 'Alert';
                  return (
                    <div
                      key={p.id}
                      onClick={() => handleSelectSearchResult(p.id)}
                      className="p-3.5 hover:bg-blue-50/70 transition-colors cursor-pointer flex items-center justify-between group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center border border-slate-200 group-hover:bg-blue-600 group-hover:text-white transition-colors shrink-0">
                          {p.initials}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-slate-800 group-hover:text-blue-700">
                              {p.name}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                isAlert
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-emerald-100 text-emerald-700'
                              }`}
                            >
                              {p.status}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {p.id} • {p.age} th • {p.gender}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-right">
                        <div className="hidden sm:block text-xs font-mono">
                          <div className="flex items-center gap-1 text-slate-700 justify-end">
                            <Activity className="w-3.5 h-3.5 text-indigo-500" />
                            <span>SVM {p.svm.toFixed(2)}g</span>
                          </div>
                          <div className="flex items-center gap-1 text-slate-500 justify-end mt-0.5">
                            <Heart className="w-3.5 h-3.5 text-rose-500" />
                            <span>{p.heartRate} bpm</span>
                          </div>
                        </div>
                        <div className="w-8 h-8 rounded-full bg-slate-100 group-hover:bg-blue-600 group-hover:text-white flex items-center justify-center text-slate-400 transition-colors">
                          <ArrowRight className="w-4 h-4" />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            {matchedPatients.length > 0 && (
              <div className="p-2.5 bg-slate-50 border-t border-slate-200 text-center text-[11px] text-slate-500">
                Klik pasien untuk membuka pemantauan langsung di Dasbor Utama
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right Zone: Controls & Profile */}
      <div className="flex items-center gap-1.5 sm:gap-2 md:gap-3 shrink-0">
        {/* Mobile Search Icon Toggle */}
        <button
          onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
          className="sm:hidden p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer active:scale-95 transition-all"
          title="Cari Pasien"
          aria-label="Cari Pasien"
        >
          <Search className="w-4 h-4" />
        </button>

        {/* Real-Time Database Status Badge (Khusus Administrator) */}
        {currentUser.role === 'Administrator' && (
          <div
            title="Status Database: Aktif, Tersimpan Persisten & Seluruh Aktivitas Web Terdata Real-Time (Khusus Administrator)"
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1 bg-white/15 rounded-full text-[11px] text-white/95 border border-white/20 select-none shadow-xs"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-semibold tracking-tight">Database: Aktif</span>
          </div>
        )}

        {/* Real-time Indonesian Date and Clock (Tampil di Tablet/Desktop agar tidak memenuhi header HP) */}
        <div
          title="Jam Simulasi Real-Time (WIB / Waktu Indonesia Barat) sinkron dengan Notifikasi & Telegram"
          className="hidden min-[560px]:flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1 bg-white/15 rounded-full text-[11px] sm:text-xs text-white/95 border border-white/20 select-none shadow-xs"
        >
          <Calendar className="w-3.5 h-3.5 text-blue-300 hidden lg:inline-block" />
          <span className="font-medium hidden lg:inline-block">{currentDateStr}</span>
          <span className="text-white/40 hidden lg:inline-block">•</span>
          <span className="font-mono font-bold tracking-wider flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse inline-block" title="Jam Simulasi Real-Time Aktif"></span>
            {currentTimeStr} <span className="text-[10px] text-blue-200 font-semibold">WIB</span>
          </span>
        </div>

        {/* Notifications Icon with Badge & Popover */}
        <div ref={notifContainerRef} className="relative shrink-0">
          <button
            onClick={() => setShowNotifMenu(!showNotifMenu)}
            className="relative p-1.5 sm:p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer active:scale-95"
            title="Lihat Notifikasi"
            aria-label="Lihat Notifikasi"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center animate-bounce shadow">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Quick Notification Dropdown */}
          {showNotifMenu && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-1.5rem)] bg-white rounded-2xl shadow-2xl border border-sky-100 py-2.5 text-slate-800 z-50 animate-in fade-in zoom-in-95">
              <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Notifikasi
                  </h4>
                  {unreadCount > 0 ? (
                    <span className="px-1.5 py-0.5 text-[10px] font-extrabold bg-rose-100 text-rose-700 rounded-full">
                      {unreadCount} baru
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-emerald-100 text-emerald-700 rounded-full">
                      Semua terbaca
                    </span>
                  )}
                </div>
                <button
                  onClick={() => {
                    if (onConfirmAllNotifications) {
                      onConfirmAllNotifications();
                    } else {
                      onMarkAllAsRead?.();
                    }
                  }}
                  disabled={unconfirmedCount === 0}
                  className={`text-[11px] font-bold flex items-center gap-1 px-2.5 py-1 rounded-lg transition-colors ${
                    unconfirmedCount > 0
                      ? 'text-sky-700 hover:text-sky-900 bg-sky-50 hover:bg-sky-100 cursor-pointer active:scale-95'
                      : 'text-emerald-700 bg-emerald-50 cursor-default'
                  }`}
                  title={
                    unconfirmedCount > 0
                      ? 'Konfirmasi seluruh notifikasi kejadian sekaligus'
                      : 'Semua notifikasi sudah terkonfirmasi'
                  }
                >
                  <CheckCheck className={`w-3.5 h-3.5 ${unconfirmedCount > 0 ? 'text-sky-600' : 'text-emerald-600'}`} />
                  <span>
                    {unconfirmedCount > 0
                      ? `Konfirmasi Semua (${unconfirmedCount})`
                      : 'Semua Sudah Terkonfirmasi'}
                  </span>
                </button>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    Tidak ada notifikasi saat ini
                  </div>
                ) : (
                  notifications.slice(0, 5).map((n) => (
                    <div
                      key={n.id}
                      onClick={() => {
                        onMarkAsRead?.(n.id);
                        onNavigate('notifications');
                        setShowNotifMenu(false);
                      }}
                      className={`p-3 hover:bg-sky-50/70 transition-colors cursor-pointer flex items-start gap-2.5 ${
                        !n.isRead ? 'bg-sky-50/30' : ''
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                          !n.isRead ? 'bg-rose-500 ring-2 ring-rose-200' : 'bg-transparent'
                        }`}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <p className="text-xs font-bold text-slate-800 truncate">
                            {n.title}
                          </p>
                          <span className="text-[10px] font-mono text-slate-500 font-semibold shrink-0">
                            {n.time} {n.time.includes('WIB') ? '' : 'WIB'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">
                          {n.description}
                        </p>
                        <p className="text-[10px] font-semibold text-sky-700 mt-1">
                          {n.patientName}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-2 border-t border-slate-100 text-center">
                <button
                  onClick={() => {
                    setShowNotifMenu(false);
                    onNavigate('notifications');
                  }}
                  className="w-full py-1.5 text-xs font-bold text-sky-600 hover:bg-sky-50 rounded-xl transition-colors cursor-pointer"
                >
                  Buka Halaman Notifikasi Lengkap →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Simbol Akun di Pojok Kanan Atas (Tampil Jelas di Mode HP & Desktop) */}
        <div ref={userMenuRef} className="relative flex items-center gap-1.5 shrink-0">
          <span className="hidden sm:inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20 text-white border border-white/30">
            {currentUser.role}
          </span>
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white text-sky-800 font-extrabold text-xs flex items-center justify-center border-2 border-white/90 shadow-md hover:bg-sky-50 transition-all cursor-pointer shrink-0 active:scale-95 ring-2 ring-sky-300/40"
            title={`Akun Pengguna: ${currentUser.firstName} ${currentUser.lastName} (${currentUser.role})`}
            aria-label="Simbol Akun Pengguna"
          >
            {/* Simbol Akun: Icon profil User untuk HP, inisial untuk Desktop */}
            <User className="w-4 h-4 text-sky-700 stroke-[2.4] sm:hidden" />
            <span className="hidden sm:inline font-extrabold">
              {currentUser.firstName?.[0] || 'U'}{currentUser.lastName?.[0] || ''}
            </span>
          </button>

          {showUserMenu && (
            <div className="absolute right-0 top-full mt-2 w-64 max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-2xl border border-sky-100 py-2 text-slate-800 z-50 animate-in fade-in zoom-in-95">
              <div className="px-4 py-2.5 border-b border-slate-100">
                <div className="flex items-center gap-2 mb-1.5">
                  <div className="w-8 h-8 rounded-full bg-sky-100 text-sky-800 font-extrabold text-xs flex items-center justify-center border border-sky-200 shrink-0">
                    {currentUser.firstName?.[0] || 'U'}{currentUser.lastName?.[0] || ''}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] text-slate-400 font-medium leading-none">Masuk sebagai</p>
                    <p className="text-xs font-bold text-slate-900 truncate mt-0.5">
                      {currentUser.firstName} {currentUser.lastName}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 truncate">{currentUser.email}</p>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <span className="text-[10px] font-bold text-sky-800 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md">
                    Peran: {currentUser.role}
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  setShowUserMenu(false);
                  onNavigate('settings');
                }}
                className="w-full text-left px-4 py-2.5 text-xs text-slate-700 hover:bg-sky-50 hover:text-sky-800 flex items-center gap-2 cursor-pointer transition-colors font-medium"
              >
                <SettingsIcon className="w-3.5 h-3.5 text-slate-400" />
                <span>Pengaturan Akun & Profil</span>
              </button>

              <button
                onClick={() => {
                  setShowUserMenu(false);
                  onLogout();
                }}
                className="w-full text-left px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2 border-t border-slate-100 cursor-pointer transition-colors font-semibold"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar (Logout)</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Search Drawer */}
      {mobileSearchOpen && (
        <div className="sm:hidden absolute top-full left-0 right-0 bg-[#0284c7] p-3 shadow-lg border-t border-sky-400/30 z-40">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/60 pointer-events-none" />
            <input
              type="text"
              autoFocus
              placeholder="Cari pasien .........."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full bg-white/25 text-white placeholder-white/65 text-xs rounded-full py-2 pl-10 pr-9 outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/60 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {cleanQuery && matchedPatients.length > 0 && (
            <div className="mt-2 bg-white rounded-xl shadow-xl overflow-hidden divide-y divide-slate-100 text-slate-800">
              {matchedPatients.map((p) => (
                <div
                  key={p.id}
                  onClick={() => handleSelectSearchResult(p.id)}
                  className="p-3 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-bold text-slate-900">{p.name}</span>
                    <p className="text-[11px] text-slate-500">
                      {p.id} • {p.device}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      p.status === 'Alert'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </header>
  );
};
