import React, { useState } from 'react';
import { Activity, AlertTriangle, HeartPulse, Radio, ShieldCheck, Zap } from 'lucide-react';
import { Patient } from '../types';

interface SimulationControlPanelProps {
  patients: Patient[];
  selectedPatientId: string;
  onSelectPatient: (id: string) => void;
  onSimulateFall: () => Promise<void>;
  onSimulateAnomaly: () => Promise<void>;
  isProcessing?: boolean;
}

export const SimulationControlPanel: React.FC<SimulationControlPanelProps> = ({
  patients,
  selectedPatientId,
  onSelectPatient,
  onSimulateFall,
  onSimulateAnomaly,
  isProcessing = false,
}) => {
  const [lastAction, setLastAction] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const run = async (label: string, action: () => Promise<void>) => {
    setProcessing(true);
    setLastAction(`Mengirim ${label.toLowerCase()}...`);
    try {
      await action();
      setLastAction(`${label} tercatat dan dikirim ke notifikasi`);
    } catch {
      setLastAction(`${label} gagal disimpan. Periksa koneksi server dan coba lagi.`);
    } finally {
      setProcessing(false);
    }
  };
  const isBusy = isProcessing || processing;

  return (
    <section className="rounded-2xl border border-sky-200 bg-white p-4 shadow-sm sm:p-5" aria-labelledby="simulation-title">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-sky-300">
            <Radio className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 id="simulation-title" className="font-bold text-slate-900">Simulasi Terintegrasi</h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" /> REALTIME
              </span>
            </div>
            <p className="mt-1 max-w-2xl text-xs text-slate-500">Uji deteksi jatuh dan anomali dari satu panel. Setiap simulasi disimpan sebagai kejadian dan langsung muncul di notifikasi seluruh perangkat.</p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
          <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          <span>API + SSE aktif</span>
        </div>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-[minmax(180px,0.8fr)_1fr_1fr]">
        <label className="text-xs font-bold text-slate-700">
          Pasien target
          <select value={selectedPatientId} onChange={(e) => onSelectPatient(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100">
            {patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.name}</option>)}
          </select>
        </label>

        <button type="button" disabled={isBusy} onClick={() => void run('Simulasi jatuh', onSimulateFall)} className="group rounded-xl border border-rose-200 bg-rose-50 p-3 text-left transition hover:border-rose-300 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60">
          <span className="flex items-center justify-between"><span className="font-bold text-rose-800">Simulasikan jatuh</span><AlertTriangle className="h-5 w-5 text-rose-600" aria-hidden="true" /></span>
          <span className="mt-1 block text-[11px] text-rose-700/80">Freefall, benturan, dan perubahan postur</span>
        </button>

        <button type="button" disabled={isBusy} onClick={() => void run('Simulasi anomali', onSimulateAnomaly)} className="group rounded-xl border border-amber-200 bg-amber-50 p-3 text-left transition hover:border-amber-300 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60">
          <span className="flex items-center justify-between"><span className="font-bold text-amber-800">Simulasikan anomali</span><HeartPulse className="h-5 w-5 text-amber-600" aria-hidden="true" /></span>
          <span className="mt-1 block text-[11px] text-amber-700/80">Lonjakan detak jantung atau penurunan SpO2</span>
        </button>
      </div>

      <div className="mt-3 flex min-h-5 items-center gap-2 text-[11px] text-slate-500" aria-live="polite">
        {isBusy ? <Activity className="h-3.5 w-3.5 animate-pulse text-sky-600" aria-hidden="true" /> : <Zap className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />}
        {lastAction || 'Pilih jenis simulasi untuk mencatat kejadian baru secara aman.'}
      </div>
    </section>
  );
};
