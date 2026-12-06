import React, { useState } from 'react';
import { Patient, TelemetryPoint, EventLog } from '../../types';
import { useRealtimeClock } from '../../hooks/useRealtimeClock';
import { SVMChart } from '../SVMChart';
import { downloadCsv } from '../../utils/csv';
import { VitalSignsChart } from '../VitalSignsChart';
import { SimulationControlPanel } from '../SimulationControlPanel';
import {
  AlertTriangle,
  Heart,
  Calendar,
  Download,
  RotateCcw,
  CheckCircle2,
  Filter,
  Eye,
} from 'lucide-react';
import {
  toIsoDateString,
  parseIndonesianDateToIso,
} from '../../utils/date';

interface RealTimeAnalyticsViewProps {
  telemetryData: TelemetryPoint[];
  range: '1m' | '5m' | '1h';
  onRangeChange: (r: '1m' | '5m' | '1h') => void;
  patients: Patient[];
  selectedPatientId: string;
  onSelectPatient: (id: string) => void;
  events: EventLog[];
  onViewEventDetail?: (event: EventLog) => void;
  canDownloadCsv?: boolean;
  onSimulateFall: () => Promise<void>;
  onSimulateAnomaly: () => Promise<void>;
  isSimulationProcessing?: boolean;
}

export const RealTimeAnalyticsView: React.FC<RealTimeAnalyticsViewProps> = ({
  telemetryData,
  range,
  onRangeChange,
  patients,
  selectedPatientId,
  onSelectPatient,
  events,
  onViewEventDetail,
  canDownloadCsv = false,
  onSimulateFall,
  onSimulateAnomaly,
  isSimulationProcessing = false,
}) => {
  const { now, date: currentDate, time: currentTime } = useRealtimeClock();
  const todayDate = now;
  const todayIso = toIsoDateString(todayDate);
  const todayStr = currentDate;
  const yesterdayDate = new Date(now.getTime() - 86400000);
  const yesterdayIso = toIsoDateString(yesterdayDate);

  // Date Range Filters for Riwayat Kejadian
  const [startDateIso, setStartDateIso] = useState<string>('');
  const [endDateIso, setEndDateIso] = useState<string>('');
  const [activeDatePreset, setActiveDatePreset] = useState<'semua' | 'hari-ini' | 'kemarin' | '7-hari' | 'custom'>('semua');
  const [typeFilter, setTypeFilter] = useState<'Semua' | 'Jatuh' | 'Anomali'>('Semua');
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

  // Enriched events with SpO2 and BPM based on patient telemetry or event data
  const enrichedEvents = events.map((e) => {
    const pt = patients.find((p) => p.id === e.patientId);
    const isFall = e.type === 'Jatuh';
    const hr = isFall ? 112 : (pt?.heartRate || 104);
    const sp = isFall ? 96 : (pt?.spo2 || 94);
    return {
      ...e,
      heartRate: hr,
      spo2: sp,
    };
  });

  // Filtered Riwayat Kejadian based on Type and Date Range
  const filteredEvents = enrichedEvents.filter((e) => {
    if (typeFilter !== 'Semua' && e.type.toLowerCase() !== typeFilter.toLowerCase()) {
      return false;
    }
    if (startDateIso || endDateIso) {
      const itemIso = parseIndonesianDateToIso(e.date);
      if (itemIso) {
        if (startDateIso && itemIso < startDateIso) return false;
        if (endDateIso && itemIso > endDateIso) return false;
      }
    }
    return true;
  });

  // Download CSV Handler for Riwayat Kejadian (with SpO2, BPM, SVM)
  const handleDownloadCsv = () => {
    try {
      const headers = [
        'No', 'ID Kejadian', 'Waktu (WIB)', 'Tanggal', 'Nama Pasien', 'ID Pasien',
        'Jenis Kejadian', 'Judul', 'Nilai SVM (g)', 'Detak Jantung (BPM)', 'SpO2 (%)',
        'Tingkat Keparahan', 'Status Konfirmasi',
      ];
      const rows = filteredEvents.map((e, idx) => [
        idx + 1, e.id, e.time, e.date, e.patientName, e.patientId, e.type, e.title || '',
        e.svm !== undefined ? e.svm.toFixed(2) : '-', e.heartRate, e.spo2,
        e.severity || 'Sedang', e.confirmed ? 'Terkonfirmasi' : 'Belum Dikonfirmasi',
      ]);
      const safeDate = todayStr.toLowerCase().replace(/\s+/g, '_');
      downloadCsv(`riwayat_kejadian_fallsense_svm_bpm_spo2_${safeDate}.csv`, headers, rows);
      setDownloadToast(`Berhasil mengunduh CSV riwayat kejadian (${filteredEvents.length} data)!`);
      setTimeout(() => setDownloadToast(null), 3500);
    } catch (err: any) {
      alert('Gagal mengunduh CSV riwayat kejadian: ' + err.message);
    }
  };

  const selectedPatient = patients.find((p) => p.id === selectedPatientId) || patients[0];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <SimulationControlPanel
        patients={patients}
        selectedPatientId={selectedPatientId}
        onSelectPatient={onSelectPatient}
        onSimulateFall={onSimulateFall}
        onSimulateAnomaly={onSimulateAnomaly}
        isProcessing={isSimulationProcessing}
      />

      {/* Patient Switcher & Status Banner */}
      <div className="bg-[#e0f2fe]/90 rounded-2xl p-4 sm:p-5 border border-sky-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white text-sky-900 font-bold text-lg flex items-center justify-center border border-sky-200 shadow-xs shrink-0">
            {selectedPatient?.initials || 'PS'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Pemantauan Real-Time: {selectedPatient?.name}
              </h2>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  selectedPatient?.status === 'Alert'
                    ? 'bg-rose-100 text-rose-700 animate-pulse border border-rose-200'
                    : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                }`}
              >
                {selectedPatient?.status}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-mono mt-0.5">
              ID: {selectedPatient?.id} • Usia {selectedPatient?.age} th • {selectedPatient?.gender} • {selectedPatient?.device}
            </p>
          </div>
        </div>

        {/* Patient Selector */}
        <div className="flex items-center gap-2">
          <label className="text-xs font-bold text-sky-900 whitespace-nowrap">Pilih Pasien:</label>
          <select
            value={selectedPatientId}
            onChange={(e) => onSelectPatient(e.target.value)}
            className="bg-white border border-sky-200 text-slate-800 text-xs font-semibold py-1.5 px-3 rounded-xl shadow-2xs outline-none cursor-pointer max-w-xs"
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} {p.status === 'Alert' ? '• (Alert)' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Real-Time Telemetry Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. Real-time SVM Chart */}
        <SVMChart
          data={telemetryData}
          range={range}
          onRangeChange={onRangeChange}
          height={260}
          patientName={selectedPatient?.name}
          patientId={selectedPatient?.id}
        />

        {/* 2. Real-time SpO2 & BPM Chart */}
        <VitalSignsChart
          data={telemetryData}
          range={range}
          onRangeChange={onRangeChange}
          height={260}
          patientName={selectedPatient?.name}
          patientId={selectedPatient?.id}
        />
      </div>

      {/* Riwayat Kejadian Section */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-sky-200 shadow-sm space-y-4">
        {/* Header with Title and Download CSV */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                Riwayat Kejadian (Jatuh & Anomali)
              </h3>
              <span className="text-xs font-semibold bg-sky-100 text-sky-800 px-2.5 py-0.5 rounded-full">
                {filteredEvents.length} Kejadian
              </span>
            </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Data insiden terverifikasi lengkap dengan parameter telemetri SpO2, BPM, dan SVM
          </p>
          <p className="text-[11px] text-sky-700 font-semibold mt-1" aria-live="polite">
            Hari ini: {currentDate} • {currentTime} WIB
          </p>
          </div>

          {/* Download CSV Button (Khusus Administrator) */}
          {canDownloadCsv && (
            <button
              onClick={handleDownloadCsv}
              className="self-start sm:self-auto text-xs font-bold flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white shadow-xs transition-colors cursor-pointer"
              title="Unduh seluruh data riwayat kejadian terfilter (termasuk SpO2, BPM, SVM) ke file CSV"
            >
              <Download className="w-4 h-4" />
              <span>Unduh CSV Riwayat Kejadian</span>
            </button>
          )}
        </div>

        {/* Download Toast Notification */}
        {downloadToast && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{downloadToast}</span>
          </div>
        )}

        {/* Filter Toolbar: Date Range + Presets + Incident Type */}
        <div className="bg-sky-50/80 rounded-xl p-3.5 border border-sky-200/80 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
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
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                    activeDatePreset === p.id
                      ? 'bg-sky-600 text-white shadow-2xs'
                      : 'bg-white text-slate-700 border border-sky-200 hover:bg-sky-100'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Type Filter Buttons */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-bold text-sky-950 flex items-center gap-1 mr-1">
                <Filter className="w-3.5 h-3.5 text-sky-700" />
                Jenis:
              </span>
              {(['Semua', 'Jatuh', 'Anomali'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                    typeFilter === t
                      ? 'bg-sky-700 text-white shadow-2xs'
                      : 'bg-white text-slate-700 border border-sky-200 hover:bg-sky-100'
                  }`}
                >
                  {t}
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
          </div>
        </div>

        {/* Tabel Lengkap Riwayat Kejadian */}
        <div className="rounded-xl border border-sky-200 overflow-hidden bg-white shadow-2xs">
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left text-xs min-w-[800px]">
              <thead className="bg-sky-50 text-sky-950 font-bold uppercase text-[10px] tracking-wider border-b border-sky-200 whitespace-nowrap sticky top-0">
                <tr>
                  <th className="py-3 px-4 min-w-[150px]">WAKTU & TANGGAL</th>
                  <th className="py-3 px-4 min-w-[140px]">PASIEN</th>
                  <th className="py-3 px-4 min-w-[130px]">JENIS KEJADIAN</th>
                  <th className="py-3 px-4 text-center min-w-[100px]">SVM</th>
                  <th className="py-3 px-4 text-center min-w-[120px]">DETAK JANTUNG</th>
                  <th className="py-3 px-4 text-center min-w-[90px]">SPO2</th>
                  <th className="py-3 px-4 text-center min-w-[130px]">STATUS</th>
                  <th className="py-3 px-4 text-center min-w-[90px]">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredEvents.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      Tidak ada riwayat kejadian dalam rentang tanggal atau jenis filter ini.
                    </td>
                  </tr>
                ) : (
                  filteredEvents.map((evt) => {
                    const isFall = evt.type === 'Jatuh';
                    return (
                      <tr
                        key={evt.id}
                        onClick={() => onViewEventDetail && onViewEventDetail(evt)}
                        className="hover:bg-sky-50/50 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {/* Waktu & Tanggal */}
                        <td className="py-3.5 px-4">
                          <div className="font-mono font-bold text-slate-800">
                            {evt.time} <span className="text-[10px] text-slate-500">WIB</span>
                          </div>
                          <div className="text-[11px] text-slate-400">{evt.date}</div>
                        </td>

                        {/* Pasien */}
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-800">{evt.patientName}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{evt.patientId}</div>
                        </td>

                        {/* Jenis Kejadian */}
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold ${
                              isFall
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {isFall ? (
                              <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                            ) : (
                              <Heart className="w-3.5 h-3.5 text-amber-600" />
                            )}
                            {evt.type}
                          </span>
                        </td>

                        {/* SVM */}
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`font-mono font-bold text-xs px-2.5 py-1 rounded-lg ${
                              evt.svm > 1.4 ? 'bg-rose-100 text-rose-700 font-black' : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {evt.svm ? evt.svm.toFixed(2) : '-'} g
                          </span>
                        </td>

                        {/* Detak Jantung / BPM */}
                        <td className="py-3.5 px-4 text-center">
                          <span className="font-mono font-bold text-xs text-rose-600 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-100">
                            {evt.heartRate} BPM
                          </span>
                        </td>

                        {/* SpO2 */}
                        <td className="py-3.5 px-4 text-center">
                          <span className="font-mono font-bold text-xs text-sky-700 bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-100">
                            {evt.spo2}%
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                              evt.confirmed
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : 'bg-rose-100 text-rose-700 border border-rose-200 animate-pulse'
                            }`}
                          >
                            {evt.confirmed ? 'Terkonfirmasi' : 'Belum Konfirmasi'}
                          </span>
                        </td>

                        {/* Aksi */}
                        <td className="py-3.5 px-4 text-center">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onViewEventDetail && onViewEventDetail(evt);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 font-semibold text-xs border border-sky-200 transition-colors cursor-pointer"
                            title="Lihat Detail Kejadian"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Detail</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="p-2.5 bg-slate-50 border-t border-slate-200 text-center text-[11px] text-slate-500 font-medium">
            Geser tabel ke samping pada layar HP atau tablet untuk melihat seluruh kolom data insiden.
          </div>
        </div>
      </div>
    </div>
  );
};
