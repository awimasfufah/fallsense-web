import React, { useState } from 'react';
import { Patient } from '../../types';
import { downloadCsv } from '../../utils/csv';
import { useRealtimeClock } from '../../hooks/useRealtimeClock';
import {
  Users,
  HeartHandshake,
  AlertTriangle,
  Search,
  SlidersHorizontal,
  Edit2,
  Trash2,
  Plus,
  Download,
  CheckCircle2,
} from 'lucide-react';

interface PatientManagementViewProps {
  patients: Patient[];
  onAddPatient: () => void;
  onEditPatient: (patient: Patient) => void;
  onDeletePatient: (id: string) => void;
  onSelectPatient: (id: string) => void;
  externalSearch?: string;
  onSearchChange?: (val: string) => void;
}

export const PatientManagementView: React.FC<PatientManagementViewProps> = ({
  patients,
  onAddPatient,
  onEditPatient,
  onDeletePatient,
  onSelectPatient,
  externalSearch,
  onSearchChange,
}) => {
  const { date: currentDate, time: currentTime } = useRealtimeClock();
  const [localSearchTerm, setLocalSearchTerm] = useState('');
  const [downloadToast, setDownloadToast] = useState<string | null>(null);

  const searchTerm = externalSearch !== undefined ? externalSearch : localSearchTerm;
  const handleSearchInput = (val: string) => {
    if (onSearchChange) {
      onSearchChange(val);
    } else {
      setLocalSearchTerm(val);
    }
  };

  const [filterStatus, setFilterStatus] = useState<'Semua' | 'Aktif' | 'Alert'>('Semua');

  // Counts
  const activeCount = patients.filter((p) => p.status === 'Aktif').length;
  const alertCount = patients.filter((p) => p.status === 'Alert').length;
  const offlineCount = patients.filter((p) => p.status === 'Offline').length;

  const filteredPatients = patients.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.device ? p.device.toLowerCase().includes(searchTerm.toLowerCase()) : false);

    const matchesStatus =
      filterStatus === 'Semua' ? true : p.status === filterStatus;

    return matchesSearch && matchesStatus;
  });

  // Handler: Unduh data pasien ke format CSV
  const handleDownloadCsv = () => {
    try {
      const headers = [
        'No', 'ID Pasien', 'Nama Pasien', 'Usia', 'Jenis Kelamin', 'Perangkat Wearable',
        'Status Pemantauan', 'Detak Jantung (BPM)', 'SpO2 (%)', 'Nilai SVM (g)',
        'Level Baterai (%)', 'Sudut Roll (°)', 'Sudut Pitch (°)', 'Sudut Yaw (°)',
      ];
      const rows = filteredPatients.map((p, idx) => [
        idx + 1, p.id, p.name, `${p.age} Tahun`, p.gender, p.device || '', p.status,
        p.heartRate, p.spo2, p.svm !== undefined ? p.svm.toFixed(2) : '1.00',
        `${p.battery}%`, p.roll, p.pitch, p.yaw,
      ]);
      const dateStr = new Date().toISOString().slice(0, 10);
      downloadCsv(`Data_Pasien_FallSense_${dateStr}.csv`, headers, rows);
      setDownloadToast(`Berhasil mengunduh data ${filteredPatients.length} pasien ke CSV.`);
      setTimeout(() => {
        setDownloadToast(null);
      }, 3500);
    } catch (err) {
      console.error('Failed to export CSV', err);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* 3 Top Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Total Pasien */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
            <Users className="w-7 h-7" />
          </div>
          <div>
            <div className="text-2xl md:text-3xl font-extrabold text-slate-800 font-mono">
              {patients.length}
            </div>
            <p className="text-xs text-slate-500 font-medium">Total pasien terdaftar</p>
          </div>
        </div>

        {/* Perangkat Aktif */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
            <HeartHandshake className="w-7 h-7" />
          </div>
          <div>
            <div className="text-2xl md:text-3xl font-extrabold text-slate-800 font-mono">
              {activeCount}
            </div>
            <p className="text-xs text-slate-500 font-medium">Perangkat aktif</p>
          </div>
        </div>

        {/* Perangkat Offline / Alert */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shrink-0">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div>
            <div className="text-2xl md:text-3xl font-extrabold text-slate-800 font-mono">
              {alertCount + offlineCount}
            </div>
            <p className="text-xs text-slate-500 font-medium">Perangkat Alert / Offline</p>
          </div>
        </div>
      </div>

      {/* Section Title & Description */}
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-slate-800 tracking-tight">
          Manajemen Pasien
        </h2>
          <p className="text-xs md:text-sm text-slate-500 mt-1">
            Kelola data pasien dan perangkat wearable yang terdaftar
          </p>
          <p className="text-[11px] text-sky-700 font-semibold mt-1" aria-live="polite">
            Hari ini: {currentDate} • {currentTime} WIB
          </p>
      </div>

      {/* Search Bar, Filter Tabs & Add Patient Button */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 max-w-lg">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Cari berdasarkan nama/ID........"
            value={searchTerm}
            onChange={(e) => handleSearchInput(e.target.value)}
            className="w-full bg-white border border-slate-300 rounded-full py-2.5 pl-11 pr-4 text-xs md:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 shadow-xs"
          />
        </div>

        {/* Filter Pills & Add Button */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium mr-1">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filter</span>
          </div>

          {(['Semua', 'Aktif', 'Alert'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                filterStatus === st
                  ? 'bg-slate-700 text-white shadow-xs'
                  : 'bg-white border border-slate-300 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {st}
            </button>
          ))}

          <button
            onClick={handleDownloadCsv}
            className="ml-1 px-3.5 py-2 bg-white border border-sky-300 hover:bg-sky-50 text-sky-800 text-xs font-bold rounded-lg shadow-2xs transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-95"
            title="Unduh data pasien ke file CSV / Excel"
          >
            <Download className="w-4 h-4 text-sky-600" />
            <span>Unduh CSV</span>
          </button>

          <button
            onClick={onAddPatient}
            className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-lg shadow transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            Tambah Pasien
          </button>
        </div>
      </div>

      {/* Download Success Feedback Toast */}
      {downloadToast && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs md:text-sm px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-xs animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">{downloadToast}</span>
        </div>
      )}

      {/* Mobile Patient Cards (< md) */}
      <div className="md:hidden space-y-3">
        {filteredPatients.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-slate-400 text-xs border border-sky-200">
            Tidak ada pasien yang sesuai dengan pencarian atau filter.
          </div>
        ) : (
          filteredPatients.map((p) => (
            <div
              key={p.id}
              onClick={() => onSelectPatient(p.id)}
              className="bg-white rounded-2xl p-4 border border-sky-200 shadow-2xs hover:border-sky-300 transition-all cursor-pointer active:scale-[0.99]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-800 font-bold text-sm flex items-center justify-center border border-sky-200 shrink-0">
                    {p.initials}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm leading-snug">
                      {p.name}
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {p.id} • {p.age} th • {p.gender}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-md text-[10px] font-bold text-white shrink-0 ${
                    p.status === 'Aktif'
                      ? 'bg-[#10b981]'
                      : p.status === 'Alert'
                      ? 'bg-[#ef4444]'
                      : 'bg-slate-400'
                  }`}
                >
                  {p.status}
                </span>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <div className="flex items-center gap-1.5 font-medium text-slate-700">
                  <span>Modul: {p.device}</span>
                </div>
                <div className="text-[11px] text-slate-500 font-mono">
                  Baterai {p.battery}%
                </div>
              </div>

              <div
                className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => onSelectPatient(p.id)}
                  className="flex-1 py-2 px-3 bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold text-xs rounded-xl border border-sky-200 transition-colors text-center"
                >
                  Pantau di Dasbor
                </button>
                <button
                  onClick={() => onEditPatient(p)}
                  title="Edit Data Pasien"
                  className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl border border-slate-200"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onDeletePatient(p.id)}
                  title="Hapus Data Pasien"
                  className="p-2 bg-slate-100 hover:bg-rose-100 text-rose-600 rounded-xl border border-slate-200"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Patient Table (>= md Tablet and Desktop) */}
      <div className="hidden md:block bg-white rounded-2xl border border-sky-200/90 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs md:text-sm">
            <thead className="bg-sky-100/90 text-sky-950 font-bold uppercase text-[11px] tracking-wider border-b border-sky-200">
              <tr>
                <th className="py-3 px-5">PASIEN</th>
                <th className="py-3 px-5">USIA / JENIS KELAMIN</th>
                <th className="py-3 px-5">PERANGKAT WEARABLE</th>
                <th className="py-3 px-5 text-center">STATUS</th>
                <th className="py-3 px-5 text-center">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPatients.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400 text-sm">
                    Tidak ada pasien yang sesuai dengan pencarian atau filter.
                  </td>
                </tr>
              ) : (
                filteredPatients.map((p) => {
                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                      onClick={() => onSelectPatient(p.id)}
                    >
                      {/* Pasien */}
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center border border-slate-200 shrink-0">
                            {p.initials}
                          </div>
                          <div>
                            <div className="font-bold text-slate-800">{p.name}</div>
                            <div className="text-[11px] text-slate-400 font-mono">{p.id}</div>
                          </div>
                        </div>
                      </td>

                      {/* Usia / Kelamin */}
                      <td className="py-3.5 px-5 text-slate-600 font-medium">
                        {p.age} th • {p.gender === 'Perempuan' ? 'P' : 'L'}
                      </td>

                      {/* Perangkat */}
                      <td className="py-3.5 px-5">
                        <div className="text-xs font-semibold text-slate-800">
                          {p.device}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {p.status === 'Offline' ? (
                            <span className="text-rose-500 font-medium">Tidak terhubung</span>
                          ) : (
                            <span>Baterai {p.battery}%</span>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-5 text-center">
                        <span
                          className={`inline-block px-3 py-1 rounded-md text-xs font-bold text-white ${
                            p.status === 'Aktif'
                              ? 'bg-[#10b981]'
                              : p.status === 'Alert'
                              ? 'bg-[#ef4444]'
                              : 'bg-slate-400'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>

                      {/* Aksi */}
                      <td
                        className="py-3.5 px-5 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => onEditPatient(p)}
                            title="Edit Data Pasien"
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors border border-slate-200 cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDeletePatient(p.id)}
                            title="Hapus Data Pasien"
                            className="p-1.5 bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600 rounded-lg transition-colors border border-slate-200 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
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
