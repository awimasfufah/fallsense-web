import React, { useState } from 'react';
import { NotificationItem } from '../../types';
import { downloadCsv } from '../../utils/csv';
import { useRealtimeClock } from '../../hooks/useRealtimeClock';
import {
  getIndonesianYesterday,
  toIsoDateString,
  parseIndonesianDateToIso,
} from '../../utils/date';
import {
  AlertTriangle,
  Heart,
  CalendarDays,
  CheckCircle2,
  CheckCheck,
  Bell,
  Clock,
  Download,
  Calendar,
  RotateCcw,
  X,
} from 'lucide-react';

interface NotificationsViewProps {
  notifications: NotificationItem[];
  onConfirmNotification: (id: string) => void;
  onConfirmAllNotifications?: () => void;
  onMarkAllAsRead?: () => void;
  canDownloadCsv?: boolean;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  notifications,
  onConfirmNotification,
  onConfirmAllNotifications,
  onMarkAllAsRead,
  canDownloadCsv = false,
}) => {
  const { now, date: currentDate, time: currentTime } = useRealtimeClock();
  const todayDate = now;
  const todayIso = toIsoDateString(todayDate);
  const todayStr = currentDate;
  const yesterdayDate = new Date(now.getTime() - 86400000);
  const yesterdayIso = toIsoDateString(yesterdayDate);
  const yesterdayStr = getIndonesianYesterday();

  const [filterTab, setFilterTab] = useState<
    'all' | 'jatuh' | 'anomali' | 'unread' | 'read'
  >('all');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Date Range Filter States
  const [startDateIso, setStartDateIso] = useState<string>('');
  const [endDateIso, setEndDateIso] = useState<string>('');
  const [activeDatePreset, setActiveDatePreset] = useState<'semua' | 'hari-ini' | 'kemarin' | '7-hari' | 'custom'>('semua');

  // Stats
  const jatuhCount = notifications.filter((n) => n.type === 'Jatuh').length;
  const anomaliCount = notifications.filter(
    (n) => n.type === 'Detak Jantung' || n.type === 'SpO2'
  ).length;
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const readCount = notifications.filter((n) => n.isRead).length;
  const unconfirmedCount = notifications.filter((n) => !n.isConfirmed).length;

  const handleConfirmAll = () => {
    if (unconfirmedCount === 0) return;
    if (onConfirmAllNotifications) {
      onConfirmAllNotifications();
    } else if (onMarkAllAsRead) {
      onMarkAllAsRead();
    }
    setFeedbackMsg('Semua notifikasi dan kejadian darurat berhasil dikonfirmasi secara serentak.');
  };

  // Presets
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

  // Filter logic
  const filtered = notifications.filter((n) => {
    // Tab filter
    if (filterTab === 'jatuh' && n.type !== 'Jatuh') return false;
    if (filterTab === 'anomali' && n.type !== 'Detak Jantung' && n.type !== 'SpO2') return false;
    if (filterTab === 'unread' && n.isRead) return false;
    if (filterTab === 'read' && !n.isRead) return false;

    // Date range filter
    if (startDateIso || endDateIso) {
      const itemIso = parseIndonesianDateToIso(n.date);
      if (itemIso) {
        if (startDateIso && itemIso < startDateIso) return false;
        if (endDateIso && itemIso > endDateIso) return false;
      }
    }
    return true;
  });

  // Download CSV Handler
  const handleDownloadCsv = () => {
    try {
      const headers = [
        'No', 'ID Notifikasi', 'Waktu (WIB)', 'Tanggal', 'Nama Pasien', 'ID Pasien',
        'Kategori / Jenis', 'Judul Notifikasi', 'Keterangan / Detail', 'Nilai SVM (g)',
        'Detak Jantung (BPM)', 'SpO2 (%)', 'Status Konfirmasi', 'Status Dibaca',
      ];
      const rows = filtered.map((n, idx) => [
        idx + 1, n.id, n.time, n.date, n.patientName, n.patientId, n.type, n.title,
        n.description, n.svm !== undefined ? n.svm.toFixed(2) : '-',
        n.heartRate !== undefined ? n.heartRate : '-', n.spo2 !== undefined ? n.spo2 : '-',
        n.isConfirmed ? 'Sudah Dikonfirmasi' : 'Belum Dikonfirmasi',
        n.isRead ? 'Sudah Dibaca' : 'Belum Dibaca',
      ]);
      const safeDate = todayStr.toLowerCase().replace(/\s+/g, '_');
      downloadCsv(`data_notifikasi_fallsense_${safeDate}.csv`, headers, rows);
      setFeedbackMsg(`Berhasil mengunduh CSV (${filtered.length} notifikasi)!`);
    } catch (err: any) {
      alert('Gagal mengunduh CSV notifikasi: ' + err.message);
    }
  };

  // Group by date
  const grouped: { [date: string]: NotificationItem[] } = {};
  filtered.forEach((n) => {
    const key = n.date || todayStr;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(n);
  });

  return (
    <div className="space-y-5 sm:space-y-6 animate-in fade-in duration-300">
      {/* 4 Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Jatuh */}
        <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shrink-0">
            <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-800 font-mono">
              {jatuhCount}
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium truncate">Total kejadian jatuh</p>
          </div>
        </div>

        {/* Anomali Vital */}
        <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shrink-0">
            <Heart className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-800 font-mono">
              {anomaliCount}
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium truncate">Anomali vital signs</p>
          </div>
        </div>

        {/* Total Kejadian */}
        <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
            <CalendarDays className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-800 font-mono">
              {notifications.length}
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium truncate">Total notifikasi sistem</p>
          </div>
        </div>

        {/* Dikonfirmasi Admin */}
        <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
            <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-800 font-mono">
              {notifications.length > 0 ? Math.round((notifications.filter((n) => n.isConfirmed).length / notifications.length) * 100) : 100}%
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium truncate">Terkonfirmasi</p>
          </div>
        </div>
      </div>

      {/* Header and Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-slate-800 tracking-tight">
            Notifikasi Kejadian
          </h2>
          <p className="text-xs md:text-sm text-slate-500 mt-0.5 sm:mt-1">
            Seluruh pemberitahuan realtime jatuh dan anomali kesehatan lansia
          </p>
          <p className="text-[11px] text-sky-700 font-semibold mt-1" aria-live="polite">
            Hari ini: {currentDate} • {currentTime} WIB
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Download CSV Button (Khusus Administrator) */}
          {canDownloadCsv && (
            <button
              onClick={handleDownloadCsv}
              className="text-xs font-bold flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-sky-300 text-sky-800 hover:bg-sky-50 transition-all shadow-2xs cursor-pointer"
              title="Unduh seluruh data notifikasi terfilter ke format CSV"
            >
              <Download className="w-4 h-4 text-sky-600" />
              <span>Unduh CSV</span>
            </button>
          )}

          {/* Tombol Konfirmasi Semua */}
          <button
            onClick={handleConfirmAll}
            disabled={unconfirmedCount === 0}
            className={`text-xs font-bold flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all ${
              unconfirmedCount > 0
                ? 'bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white shadow-xs cursor-pointer active:scale-95'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
            }`}
            title={
              unconfirmedCount > 0
                ? 'Konfirmasi seluruh notifikasi kejadian sekaligus tanpa harus 1 per 1'
                : 'Semua notifikasi kejadian telah terkonfirmasi'
            }
          >
            <CheckCheck className={`w-4 h-4 ${unconfirmedCount > 0 ? 'text-white' : 'text-emerald-600'}`} />
            <span>
              {unconfirmedCount > 0
                ? `Konfirmasi Semua (${unconfirmedCount})`
                : 'Semua Sudah Terkonfirmasi'}
            </span>
          </button>
        </div>
      </div>

      {/* Success Feedback Banner */}
      {feedbackMsg && (
        <div
          role="status"
          aria-live="polite"
          className="bg-sky-50 border border-sky-300 text-sky-800 text-xs md:text-sm px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-xs animate-in fade-in slide-in-from-top-2"
        >
          <CheckCheck className="w-4 h-4 text-sky-600 shrink-0" />
          <span className="font-semibold flex-1">{feedbackMsg}</span>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            aria-label="Tutup pesan notifikasi"
            title="Tutup pesan"
            className="p-1 rounded-md text-sky-700 hover:bg-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Date Range Filter Bar */}
      <div className="bg-sky-50/90 border border-sky-200 rounded-2xl p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-sky-700" />
            <span className="text-xs font-bold text-sky-950">Filter Rentang Tanggal:</span>
          </div>

          {/* Presets */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'semua', label: 'Semua Tanggal' },
                { id: 'hari-ini', label: 'Hari Ini' },
                { id: 'kemarin', label: 'Kemarin' },
                { id: '7-hari', label: '7 Hari Terakhir' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPreset(p.id)}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  activeDatePreset === p.id
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-white text-sky-800 border border-sky-200 hover:bg-sky-100/60'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Date Inputs */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 border-t border-sky-200/70 text-xs">
          <div className="flex items-center gap-2 flex-1">
            <label className="text-[11px] font-semibold text-slate-600 whitespace-nowrap">Dari:</label>
            <input
              type="date"
              value={startDateIso}
              onChange={(e) => handleCustomDateChange(e.target.value, endDateIso)}
              className="bg-white border border-sky-200 rounded-lg px-2.5 py-1 text-slate-800 font-mono text-xs focus:outline-none focus:ring-1 focus:ring-sky-500 w-full sm:w-auto"
            />
          </div>
          <div className="flex items-center gap-2 flex-1">
            <label className="text-[11px] font-semibold text-slate-600 whitespace-nowrap">Sampai:</label>
            <input
              type="date"
              value={endDateIso}
              onChange={(e) => handleCustomDateChange(startDateIso, e.target.value)}
              className="bg-white border border-sky-200 rounded-lg px-2.5 py-1 text-slate-800 font-mono text-xs focus:outline-none focus:ring-1 focus:ring-sky-500 w-full sm:w-auto"
            />
          </div>
          {(startDateIso || endDateIso) && (
            <button
              type="button"
              onClick={() => setPreset('semua')}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1 px-2 py-1 cursor-pointer self-end sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
          <div className="text-[11px] font-medium text-sky-800 sm:ml-auto">
            Menampilkan <strong>{filtered.length}</strong> dari {notifications.length} notifikasi
          </div>
        </div>
      </div>

      {/* Filter Tabs - Blue Theme */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setFilterTab('all')}
          className={`px-3.5 sm:px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
            filterTab === 'all'
              ? 'bg-sky-600 text-white shadow-xs border border-sky-600'
              : 'bg-white text-slate-700 border border-slate-300 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-300'
          }`}
        >
          Semua ({notifications.length})
        </button>
        <button
          onClick={() => setFilterTab('jatuh')}
          className={`px-3.5 sm:px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
            filterTab === 'jatuh'
              ? 'bg-sky-600 text-white shadow-xs border border-sky-600'
              : 'bg-white text-slate-700 border border-slate-300 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-300'
          }`}
        >
          Jatuh ({jatuhCount})
        </button>
        <button
          onClick={() => setFilterTab('anomali')}
          className={`px-3.5 sm:px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
            filterTab === 'anomali'
              ? 'bg-sky-600 text-white shadow-xs border border-sky-600'
              : 'bg-white text-slate-700 border border-slate-300 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-300'
          }`}
        >
          Anomali vital ({anomaliCount})
        </button>
        <button
          onClick={() => setFilterTab('unread')}
          className={`px-3.5 sm:px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
            filterTab === 'unread'
              ? 'bg-sky-600 text-white shadow-xs border border-sky-600'
              : 'bg-white text-slate-700 border border-slate-300 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-300'
          }`}
        >
          Belum dibaca ({unreadCount})
        </button>
        <button
          onClick={() => setFilterTab('read')}
          className={`px-3.5 sm:px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
            filterTab === 'read'
              ? 'bg-sky-600 text-white shadow-xs border border-sky-600'
              : 'bg-white text-slate-700 border border-slate-300 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-300'
          }`}
        >
          Sudah dibaca ({readCount})
        </button>
      </div>

      {/* Grouped Notifications List */}
      <div className="space-y-6">
        {Object.keys(grouped).length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center text-slate-400 border border-slate-200">
            <Bell className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <p className="text-sm">Tidak ada notifikasi dalam rentang tanggal atau kategori ini.</p>
          </div>
        ) : (
          Object.entries(grouped).map(([dateLabel, notifs]) => {
            const unconfirmedInGroup = notifs.filter((n) => !n.isConfirmed).length;
            return (
              <div key={dateLabel} className="space-y-3">
                {/* Date Group Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 px-1 text-xs">
                  {/* Left: Date with Badge */}
                  <div className="flex items-center gap-2 font-bold text-slate-700">
                    <span>{dateLabel}</span>
                    {dateLabel === todayStr && (
                      <span className="text-[10px] uppercase font-extrabold bg-sky-100 text-sky-800 px-2 py-0.5 rounded-md">
                        Hari Ini
                      </span>
                    )}
                    {dateLabel === yesterdayStr && (
                      <span className="text-[10px] uppercase font-extrabold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                        Kemarin
                      </span>
                    )}
                  </div>

                  {/* Right: Confirmation Status Pill */}
                  <div>
                    {unconfirmedInGroup > 0 ? (
                      <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200/90 px-2.5 py-1 rounded-full shadow-2xs">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        <span>{unconfirmedInGroup} BELUM DIKONFIRMASI</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/90 px-2.5 py-1 rounded-full shadow-2xs">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>SEMUA SUDAH DIKONFIRMASI</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Notification Items */}
                <div className="space-y-3">
                  {notifs.map((n) => {
                    const isFall = n.type === 'Jatuh';
                    return (
                      <div
                        key={n.id}
                        className={`bg-white rounded-2xl p-3.5 sm:p-4 md:p-5 border transition-all ${
                          !n.isRead
                            ? 'border-rose-300 ring-2 ring-rose-100 shadow-sm'
                            : 'border-slate-200 shadow-2xs'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          {/* Main Info */}
                          <div className="flex items-start gap-3 min-w-0">
                            {/* Icon Pill */}
                            <div
                              className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 border ${
                                isFall
                                  ? 'bg-rose-50 border-rose-200 text-rose-600'
                                  : 'bg-amber-50 border-amber-200 text-amber-600'
                              }`}
                            >
                              {isFall ? (
                                <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5" />
                              ) : (
                                <Heart className="w-4 h-4 sm:w-5 sm:h-5" />
                              )}
                            </div>

                            {/* Text Details */}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="text-xs sm:text-sm md:text-base font-bold text-slate-800">
                                  {n.title}
                                </h3>
                                {!n.isRead && (
                                  <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                                )}
                              </div>
                              <p className="text-xs md:text-sm text-slate-600 mt-1 leading-relaxed">
                                {n.description}
                              </p>
                              <div className="flex items-center gap-2 sm:gap-3 mt-2 flex-wrap">
                                <span className="text-[10px] sm:text-[11px] font-semibold text-sky-800 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded">
                                  {n.patientInitials} • {n.patientName} ({n.patientId})
                                </span>
                                {n.svm !== undefined && (
                                  <span className="text-[10px] sm:text-[11px] font-mono text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                                    SVM: {n.svm.toFixed(2)}g
                                  </span>
                                )}
                                {n.heartRate !== undefined && (
                                  <span className="text-[10px] sm:text-[11px] font-mono text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded">
                                    HR: {n.heartRate} BPM
                                  </span>
                                )}
                                {n.spo2 !== undefined && (
                                  <span className="text-[10px] sm:text-[11px] font-mono text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded">
                                    SpO2: {n.spo2}%
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Time & Confirmation Button */}
                          <div className="flex items-center sm:flex-col sm:items-end justify-between sm:justify-start gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
                            <span className="text-xs font-mono font-bold text-slate-700 bg-slate-50 border border-slate-200/90 px-2 py-0.5 rounded-md flex items-center gap-1 shadow-2xs">
                              <Clock className="w-3 h-3 text-sky-600" />
                              <span>{n.time} {n.time.includes('WIB') ? '' : 'WIB'}</span>
                            </span>
                            {!n.isConfirmed ? (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onConfirmNotification(n.id);
                                }}
                                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors cursor-pointer"
                              >
                                Konfirmasi
                              </button>
                            ) : (
                              <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                                Terkonfirmasi
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
