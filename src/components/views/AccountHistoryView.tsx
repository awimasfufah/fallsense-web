import React, { useState } from 'react';
import { AccountAuditLog } from '../../types';
import { downloadCsv } from '../../utils/csv';
import { useRealtimeClock } from '../../hooks/useRealtimeClock';
import {
  LogIn,
  LogOut,
  KeyRound,
  UserCog,
  UserPlus,
  Trash2,
  Calendar,
  Search,
  Download,
  RotateCcw,
  CheckCircle2,
  ShieldCheck,
  Clock,
  Filter,
  Database,
  Activity,
  Bell,
  Eye,
  Navigation,
  SlidersHorizontal,
  AlertTriangle,
  FileSpreadsheet,
} from 'lucide-react';
import {
  toIsoDateString,
  parseIndonesianDateToIso,
} from '../../utils/date';

interface AccountHistoryViewProps {
  logs: AccountAuditLog[];
}

export const AccountHistoryView: React.FC<AccountHistoryViewProps> = ({ logs }) => {
  const { now, date: currentDate, time: currentTime } = useRealtimeClock();
  const todayDate = now;
  const todayIso = toIsoDateString(todayDate);
  const todayStr = currentDate;
  const yesterdayDate = new Date(now.getTime() - 86400000);
  const yesterdayIso = toIsoDateString(yesterdayDate);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('SEMUA');
  const [startDateIso, setStartDateIso] = useState<string>('');
  const [endDateIso, setEndDateIso] = useState<string>('');
  const [activeDatePreset, setActiveDatePreset] = useState<'semua' | 'hari-ini' | 'kemarin' | '7-hari' | 'custom'>('semua');
  const [downloadToast, setDownloadToast] = useState<string | null>(null);

  const setPreset = (preset: 'semua' | 'hari-ini' | 'kemarin' | '7-hari') => {
    setActiveDatePreset(preset);
    if (preset === 'semua') {
      setStartDateIso('');
      setEndDateIso('');
    } else if (preset === 'hari-ini') {
      setStartDateIso(todayIso);
      setEndDateIso(todayIso);
    } else if (preset === 'kemarin') {
      setStartDateIso(yesterdayIso);
      setEndDateIso(yesterdayIso);
    } else if (preset === '7-hari') {
      const past7 = new Date(Date.now() - 7 * 86400000);
      setStartDateIso(toIsoDateString(past7));
      setEndDateIso(todayIso);
    }
  };

  const handleCustomDateChange = (start: string, end: string) => {
    setStartDateIso(start);
    setEndDateIso(end);
    setActiveDatePreset('custom');
  };

  // Filtered logs
  const filteredLogs = logs.filter((l) => {
    // Action filter
    if (actionFilter !== 'SEMUA') {
      if (actionFilter === 'PASIEN') {
        if (!['TAMBAH_PASIEN', 'UBAH_PASIEN', 'HAPUS_PASIEN', 'LIHAT_PASIEN'].includes(l.action)) return false;
      } else if (actionFilter === 'NOTIFIKASI') {
        if (!['KONFIRMASI_NOTIFIKASI', 'KONFIRMASI_SEMUA_NOTIFIKASI', 'BACA_NOTIFIKASI', 'BACA_SEMUA_NOTIFIKASI'].includes(l.action)) return false;
      } else if (actionFilter === 'SIMULASI') {
        if (!['SIMULASI_JATUH', 'SIMULASI_ANOMALI'].includes(l.action)) return false;
      } else if (actionFilter === 'DATABASE') {
        if (!['CADANGAN_DATABASE', 'VERIFIKASI_DATABASE'].includes(l.action)) return false;
      } else if (l.action !== actionFilter) {
        return false;
      }
    }
    // Date range
    if (startDateIso || endDateIso) {
      const itemIso = parseIndonesianDateToIso(l.date);
      if (itemIso) {
        if (startDateIso && itemIso < startDateIso) return false;
        if (endDateIso && itemIso > endDateIso) return false;
      }
    }
    // Search query
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const match =
        l.userName.toLowerCase().includes(q) ||
        l.userEmail.toLowerCase().includes(q) ||
        l.userRole.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q) ||
        l.id.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  // Counts
  const loginCount = logs.filter((l) => l.action === 'LOGIN').length;
  const logoutCount = logs.filter((l) => l.action === 'LOGOUT').length;
  const passwordChangeCount = logs.filter((l) => l.action === 'GANTI_PASSWORD').length;
  const profileChangeCount = logs.filter((l) => l.action === 'UBAH_PROFIL' || l.action === 'DAFTAR_AKUN' || l.action === 'HAPUS_AKUN').length;
  const patientChangeCount = logs.filter((l) => ['TAMBAH_PASIEN', 'UBAH_PASIEN', 'HAPUS_PASIEN'].includes(l.action)).length;
  const accountChangeCount = logs.filter((l) => ['DAFTAR_AKUN', 'UBAH_PROFIL', 'HAPUS_AKUN', 'GANTI_PASSWORD'].includes(l.action)).length;
  const successfulChangeCount = logs.filter((l) => l.status === 'Sukses' && ['TAMBAH_PASIEN', 'UBAH_PASIEN', 'HAPUS_PASIEN', 'DAFTAR_AKUN', 'UBAH_PROFIL', 'HAPUS_AKUN', 'GANTI_PASSWORD'].includes(l.action)).length;
  const changeVisuals = [
    { label: 'Data pasien', count: patientChangeCount, color: 'bg-sky-500', icon: UserPlus },
    { label: 'Data akun & sandi', count: accountChangeCount, color: 'bg-violet-500', icon: UserCog },
    { label: 'Berhasil tersimpan', count: successfulChangeCount, color: 'bg-emerald-500', icon: CheckCircle2 },
  ];
  const maxChangeCount = Math.max(...changeVisuals.map((item) => item.count), 1);

  // Download CSV Handler
  const handleDownloadCsv = () => {
    try {
      const headers = [
        'No', 'ID Aktivitas', 'Waktu', 'Tanggal', 'Nama Pengguna', 'Alamat Email',
        'Peran Akun', 'Jenis Aktivitas', 'Keterangan Perubahan / Aktivitas', 'Status',
      ];
      const rows = filteredLogs.map((l, idx) => [
        idx + 1, l.id, l.time, l.date, l.userName, l.userEmail, l.userRole,
        l.action, l.details, l.status,
      ]);
      const safeDate = todayStr.toLowerCase().replace(/\s+/g, '_');
      downloadCsv(`riwayat_aktivitas_akun_fallsense_${safeDate}.csv`, headers, rows);
      setDownloadToast(`Berhasil mengunduh CSV riwayat akun (${filteredLogs.length} data)!`);
      setTimeout(() => setDownloadToast(null), 3500);
    } catch (err: any) {
      alert('Gagal mengunduh CSV riwayat akun: ' + err.message);
    }
  };

  const getActionBadge = (action: AccountAuditLog['action']) => {
    switch (action) {
      case 'LOGIN':
        return {
          label: 'LOG IN',
          icon: LogIn,
          className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        };
      case 'LOGOUT':
        return {
          label: 'LOG OUT',
          icon: LogOut,
          className: 'bg-slate-100 text-slate-700 border-slate-300',
        };
      case 'GANTI_PASSWORD':
        return {
          label: 'GANTI KATA SANDI',
          icon: KeyRound,
          className: 'bg-amber-50 text-amber-800 border-amber-200',
        };
      case 'UBAH_PROFIL':
        return {
          label: 'UBAH PROFIL',
          icon: UserCog,
          className: 'bg-blue-50 text-blue-700 border-blue-200',
        };
      case 'DAFTAR_AKUN':
        return {
          label: 'DAFTAR AKUN BARU',
          icon: UserPlus,
          className: 'bg-purple-50 text-purple-700 border-purple-200',
        };
      case 'HAPUS_AKUN':
        return {
          label: 'HAPUS AKUN',
          icon: Trash2,
          className: 'bg-rose-50 text-rose-700 border-rose-200',
        };
      case 'TAMBAH_PASIEN':
        return {
          label: 'TAMBAH PASIEN',
          icon: UserPlus,
          className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        };
      case 'UBAH_PASIEN':
        return {
          label: 'UBAH PASIEN',
          icon: UserCog,
          className: 'bg-sky-50 text-sky-700 border-sky-200',
        };
      case 'HAPUS_PASIEN':
        return {
          label: 'HAPUS PASIEN',
          icon: Trash2,
          className: 'bg-rose-50 text-rose-700 border-rose-200',
        };
      case 'KONFIRMASI_NOTIFIKASI':
      case 'KONFIRMASI_SEMUA_NOTIFIKASI':
        return {
          label: 'KONFIRMASI ALARM',
          icon: CheckCircle2,
          className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        };
      case 'BACA_NOTIFIKASI':
      case 'BACA_SEMUA_NOTIFIKASI':
        return {
          label: 'BACA NOTIFIKASI',
          icon: Bell,
          className: 'bg-sky-50 text-sky-700 border-sky-200',
        };
      case 'SIMULASI_JATUH':
        return {
          label: 'SIMULASI JATUH',
          icon: AlertTriangle,
          className: 'bg-rose-50 text-rose-700 border-rose-200',
        };
      case 'SIMULASI_ANOMALI':
        return {
          label: 'SIMULASI ANOMALI',
          icon: Activity,
          className: 'bg-amber-50 text-amber-800 border-amber-200',
        };
      case 'NAVIGASI_HALAMAN':
        return {
          label: 'NAVIGASI WEB',
          icon: Navigation,
          className: 'bg-blue-50 text-blue-700 border-blue-200',
        };
      case 'LIHAT_PASIEN':
        return {
          label: 'LIHAT PASIEN',
          icon: Eye,
          className: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        };
      case 'UBAH_RENTANG_GRAFIK':
        return {
          label: 'RENTANG GRAFIK',
          icon: SlidersHorizontal,
          className: 'bg-violet-50 text-violet-700 border-violet-200',
        };
      case 'CADANGAN_DATABASE':
        return {
          label: 'CADANGAN DATABASE',
          icon: Database,
          className: 'bg-emerald-50 text-emerald-800 border-emerald-300',
        };
      case 'VERIFIKASI_DATABASE':
        return {
          label: 'VERIFIKASI DATABASE',
          icon: Database,
          className: 'bg-teal-50 text-teal-800 border-teal-300',
        };
      case 'EKSPOR_DATA_CSV':
        return {
          label: 'EKSPOR CSV',
          icon: FileSpreadsheet,
          className: 'bg-cyan-50 text-cyan-800 border-cyan-300',
        };
      default:
        return {
          label: action,
          icon: ShieldCheck,
          className: 'bg-slate-50 text-slate-700 border-slate-200',
        };
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* 4 Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Aktivitas */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-800 font-mono">
              {logs.length}
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium">Total riwayat akun</p>
          </div>
        </div>

        {/* Sesi Masuk (Login) */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
            <LogIn className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-800 font-mono">
              {loginCount}
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium">Sesi masuk (Log In)</p>
          </div>
        </div>

        {/* Sesi Keluar (Logout) */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 shrink-0">
            <LogOut className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-800 font-mono">
              {logoutCount}
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium">Sesi keluar (Log Out)</p>
          </div>
        </div>

        {/* Perubahan Sandi & Akun */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shrink-0">
            <KeyRound className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-800 font-mono">
              {passwordChangeCount + profileChangeCount}
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium">Perubahan sandi & akun</p>
          </div>
        </div>
      </div>

      {/* Visual Change Summary */}
      <section className="bg-white rounded-2xl border border-sky-200 shadow-sm p-4 sm:p-5" aria-labelledby="change-summary-title">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 id="change-summary-title" className="text-sm sm:text-base font-bold text-slate-800 flex items-center gap-2">
              <Activity className="w-4 h-4 text-sky-600" />
              Visual Perubahan Data
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">Ringkasan perubahan yang tersimpan permanen di database.</p>
          </div>
          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-1">
            {patientChangeCount + accountChangeCount} perubahan tercatat
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {changeVisuals.map((item) => {
            const Icon = item.icon;
            const width = item.count === 0 ? 0 : Math.max((item.count / maxChangeCount) * 100, 8);
            return (
              <div key={item.label} className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
                    <Icon className="w-3.5 h-3.5 text-slate-500" />
                    {item.label}
                  </span>
                  <strong className="text-lg font-extrabold text-slate-800 font-mono">{item.count}</strong>
                </div>
                <div className="h-2 rounded-full bg-slate-200 overflow-hidden" role="progressbar" aria-label={`${item.label}: ${item.count}`} aria-valuenow={item.count} aria-valuemin={0} aria-valuemax={maxChangeCount}>
                  <div className={`h-full rounded-full ${item.color} transition-all duration-500`} style={{ width: `${width}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Header and Download Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl md:text-2xl font-bold text-slate-800 tracking-tight">
              Riwayat Akun Real-Time
            </h2>
            <span className="flex items-center gap-1 text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Audit Log
            </span>
          </div>
          <p className="text-xs md:text-sm text-slate-500 mt-0.5">
            Log aktivitas masuk (login), keluar (logout), perubahan kata sandi, dan perubahan data akun secara real-time
          </p>
          <p className="text-[11px] text-sky-700 font-semibold mt-1" aria-live="polite">
            Hari ini: {currentDate} • {currentTime} WIB
          </p>
        </div>

        {/* Download CSV Button */}
        <button
          onClick={handleDownloadCsv}
          className="text-xs font-bold flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
          title="Unduh data audit riwayat akun ke file CSV"
        >
          <Download className="w-4 h-4" />
          <span>Unduh CSV Riwayat Akun</span>
        </button>
      </div>

      {/* Download Toast Notification */}
      {downloadToast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{downloadToast}</span>
        </div>
      )}

      {/* Filter Toolbar Card */}
      <div className="bg-sky-50/80 rounded-2xl p-4 border border-sky-200/90 space-y-3.5">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari nama, email, peran, atau aktivitas..."
              className="w-full bg-white border border-sky-200 rounded-xl pl-9 pr-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs"
            />
          </div>

          {/* Quick Date Presets */}
          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            <span className="font-bold text-sky-950 flex items-center gap-1 mr-1">
              <Calendar className="w-3.5 h-3.5 text-sky-700" />
              Rentang:
            </span>
            {(
              [
                { id: 'semua', label: 'Semua' },
                { id: 'hari-ini', label: 'Hari Ini' },
                { id: 'kemarin', label: 'Kemarin' },
                { id: '7-hari', label: '7 Hari Terakhir' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                onClick={() => setPreset(p.id)}
                className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                  activeDatePreset === p.id
                    ? 'bg-sky-600 text-white shadow-2xs'
                    : 'bg-white text-slate-700 border border-sky-200 hover:bg-sky-100'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Date Pickers */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 border-t border-sky-200/60 text-xs">
          <div className="flex items-center gap-2 flex-1">
            <span className="text-[11px] font-semibold text-slate-600">Dari:</span>
            <input
              type="date"
              value={startDateIso}
              onChange={(e) => handleCustomDateChange(e.target.value, endDateIso)}
              className="bg-white border border-sky-200 rounded-lg px-2.5 py-1 text-slate-800 font-mono text-xs focus:outline-none focus:ring-1 focus:ring-sky-500 w-full sm:w-auto"
            />
          </div>
          <div className="flex items-center gap-2 flex-1">
            <span className="text-[11px] font-semibold text-slate-600">Sampai:</span>
            <input
              type="date"
              value={endDateIso}
              onChange={(e) => handleCustomDateChange(startDateIso, e.target.value)}
              className="bg-white border border-sky-200 rounded-lg px-2.5 py-1 text-slate-800 font-mono text-xs focus:outline-none focus:ring-1 focus:ring-sky-500 w-full sm:w-auto"
            />
          </div>
          {(startDateIso || endDateIso) && (
            <button
              onClick={() => setPreset('semua')}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1 px-2 py-1 cursor-pointer self-end sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
          <div className="text-[11px] font-medium text-sky-800 sm:ml-auto">
            Menampilkan <strong>{filteredLogs.length}</strong> dari {logs.length} catatan aktivitas
          </div>
        </div>

        {/* Activity Action Filter Pills */}
        <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-sky-200/60 text-xs">
          <span className="font-bold text-sky-950 flex items-center gap-1 mr-1">
            <Filter className="w-3.5 h-3.5 text-sky-700" />
            Jenis Aktivitas:
          </span>
          {(
            [
              { id: 'SEMUA', label: 'Semua Aktivitas' },
              { id: 'LOGIN', label: 'Log In' },
              { id: 'LOGOUT', label: 'Log Out' },
              { id: 'GANTI_PASSWORD', label: 'Kata Sandi' },
              { id: 'UBAH_PROFIL', label: 'Profil Akun' },
              { id: 'PASIEN', label: 'Data Pasien' },
              { id: 'NOTIFIKASI', label: 'Alarm & Notifikasi' },
              { id: 'SIMULASI', label: 'Simulasi Sensor' },
              { id: 'NAVIGASI_HALAMAN', label: 'Navigasi Web' },
              { id: 'DATABASE', label: 'Database & Cadangan' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActionFilter(tab.id)}
              className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                actionFilter === tab.id
                  ? 'bg-sky-700 text-white shadow-2xs'
                  : 'bg-white text-slate-700 border border-sky-200 hover:bg-sky-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Account Audit Log Table */}
      <div className="bg-white rounded-2xl border border-sky-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[720px]">
            <thead className="bg-sky-100/80 text-sky-950 font-bold uppercase text-[11px] tracking-wider border-b border-sky-200 whitespace-nowrap sticky top-0">
              <tr>
                <th className="py-3 px-4">WAKTU (WIB) & TANGGAL</th>
                <th className="py-3 px-4">PENGGUNA & PERAN</th>
                <th className="py-3 px-4 text-center">JENIS AKTIVITAS</th>
                <th className="py-3 px-4">KETERANGAN & DETAIL PERUBAHAN</th>
                <th className="py-3 px-4 text-center">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    Tidak ada riwayat aktivitas akun yang cocok dengan filter atau pencarian.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const badge = getActionBadge(log.action);
                  const Icon = badge.icon;
                  return (
                    <tr key={log.id} className="hover:bg-sky-50/40 transition-colors">
                      {/* Waktu & Tanggal */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 font-mono font-bold text-slate-800">
                          <Clock className="w-3.5 h-3.5 text-sky-600" />
                          <span>{log.time}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{log.date}</div>
                      </td>

                      {/* Pengguna & Peran */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{log.userName}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{log.userEmail}</div>
                        <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.2 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                          {log.userRole}
                        </span>
                      </td>

                      {/* Jenis Aktivitas */}
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold border ${badge.className}`}
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span>{badge.label}</span>
                        </span>
                      </td>

                      {/* Detail Keterangan */}
                      <td className="py-3.5 px-4 text-slate-700">
                        <p className="font-medium text-xs leading-relaxed">{log.details}</p>
                        {log.device && (
                          <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">
                            Akses: {log.device}
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{log.status}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
