import React from 'react';
import { Patient, NotificationItem } from '../../types';
import { AlertBanner } from '../AlertBanner';
import { OrientationCard } from '../OrientationCard';
import {
  BatteryCharging,
  Wifi,
  Radio,
  Heart,
  Droplets,
  Activity,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';

interface DashboardViewProps {
  patient: Patient;
  criticalAlert: NotificationItem | null;
  onConfirmAlert: (id: string) => void;
  onSelectPatient: (id: string) => void;
  allPatients: Patient[];
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  patient,
  criticalAlert,
  onConfirmAlert,
  onSelectPatient,
  allPatients,
}) => {
  const isAlert = patient.status === 'Alert';
  const isNormal = patient.status === 'Aktif';

  return (
    <div className="flex-1 flex flex-col space-y-4 sm:space-y-5 animate-in fade-in duration-300 w-full pb-6 md:pb-0">
      {/* Red Critical Alert Banner */}
      <AlertBanner alert={criticalAlert} onConfirm={onConfirmAlert} />

      {/* Main Grid: Patient Info (Left) + Orientation (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 flex-1 items-stretch min-h-0">
        {/* Left Column: Active Patient Card */}
        <div className="lg:col-span-6 bg-[#e0f2fe]/90 rounded-2xl p-3.5 sm:p-5 md:p-6 border border-sky-200/90 shadow-sm flex flex-col justify-between h-auto lg:h-full">
          <div className="flex flex-col flex-1 justify-between">
            {/* Patient Header */}
            <div className="flex flex-col gap-2.5 sm:gap-3">
              <div className="flex items-center justify-between gap-2.5 sm:gap-3">
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-2xl bg-white text-sky-900 font-bold text-sm sm:text-lg flex items-center justify-center border border-sky-200 shadow-xs">
                      {patient.initials}
                    </div>
                    <span
                      className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-white ${
                        isNormal
                          ? 'bg-emerald-500'
                          : isAlert
                          ? 'bg-rose-500 animate-ping'
                          : 'bg-slate-400'
                      }`}
                    />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-xl font-bold text-slate-800 tracking-tight leading-tight">
                      {patient.name}
                    </h2>
                    <p className="text-[11px] sm:text-xs text-slate-500 font-medium mt-0.5">
                      {patient.age} th • {patient.gender} • {patient.id}
                    </p>
                  </div>
                </div>

                {/* Status Badge */}
                <span
                  className={`text-[10px] sm:text-xs font-bold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg shrink-0 ${
                    isAlert
                      ? 'bg-rose-100 text-rose-700 animate-pulse border border-rose-200'
                      : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {patient.status === 'Aktif' ? 'Normal' : patient.status}
                </span>
              </div>

              {/* Patient Quick Selector Bar */}
              {allPatients.length > 1 ? (
                <div className="flex items-center gap-2 pt-2 border-t border-sky-200/70">
                  <label className="text-[10px] sm:text-[11px] text-sky-900 font-bold whitespace-nowrap shrink-0">
                    Ganti Pasien:
                  </label>
                  <div className="relative flex-1 min-w-0">
                    <select
                      value={patient.id}
                      onChange={(e) => onSelectPatient(e.target.value)}
                      className="w-full bg-white text-slate-800 text-[11px] sm:text-xs font-semibold py-1.5 px-2.5 sm:px-3 rounded-xl border border-sky-200 shadow-2xs outline-none cursor-pointer"
                    >
                      {allPatients.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} {p.status === 'Alert' ? '• (Alert)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between pt-2 border-t border-sky-200/70 text-[11px] text-sky-900">
                  <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                    Pasien Terhubung Khusus Akun Anda
                  </span>
                  <span className="text-[10px] bg-white px-2 py-0.5 rounded-md border border-sky-200 font-bold text-sky-800 shrink-0">
                    1 Akun 1 Pasien
                  </span>
                </div>
              )}
            </div>

            {/* 4 Colored Metric Chips */}
            <div className="grid grid-cols-2 gap-2 sm:gap-3.5 my-2.5 sm:my-4 flex-1 items-stretch">
              {/* Detak Jantung */}
              <div className="bg-[#10b981] text-white rounded-xl p-2.5 sm:p-3.5 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] sm:text-[11px] font-bold tracking-wider uppercase block text-emerald-100">
                    DETAK JANTUNG
                  </span>
                  <Heart className="w-3.5 h-3.5 text-emerald-200 shrink-0 ml-1" />
                </div>
                <div className="text-lg sm:text-2xl font-extrabold my-auto py-0.5 sm:py-1 tracking-tight font-mono tabular-nums">
                  {patient.heartRate}{' '}
                  <span className="text-xs font-normal text-emerald-100">Bpm</span>
                </div>
                <span className="text-[9px] sm:text-[10px] text-emerald-100/90 font-medium block leading-tight">
                  Rentang: 60 - 100 Bpm
                </span>
              </div>

              {/* SpO2 */}
              <div className="bg-[#0284c7] text-white rounded-xl p-2.5 sm:p-3.5 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] sm:text-[11px] font-bold tracking-wider uppercase block text-sky-100">
                    SpO2
                  </span>
                  <Droplets className="w-3.5 h-3.5 text-sky-200 shrink-0 ml-1" />
                </div>
                <div className="text-lg sm:text-2xl font-extrabold my-auto py-0.5 sm:py-1 tracking-tight font-mono tabular-nums">
                  {patient.spo2}{' '}
                  <span className="text-xs font-normal text-sky-100">%</span>
                </div>
                <span className="text-[9px] sm:text-[10px] text-sky-100/90 font-medium block leading-tight">
                  Saturasi: ≥95% Optimal
                </span>
              </div>

              {/* SVM Terkini */}
              <div className="bg-[#f59e0b] text-white rounded-xl p-2.5 sm:p-3.5 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] sm:text-[11px] font-bold tracking-wider uppercase block text-amber-100">
                    SVM TERKINI
                  </span>
                  <Activity className="w-3.5 h-3.5 text-amber-200 shrink-0 ml-1" />
                </div>
                <div className="text-lg sm:text-2xl font-extrabold my-auto py-0.5 sm:py-1 tracking-tight font-mono tabular-nums">
                  {patient.svm.toFixed(2)}{' '}
                  <span className="text-xs font-normal text-amber-100">g</span>
                </div>
                <span className="text-[9px] sm:text-[10px] text-amber-100/90 font-medium block leading-tight">
                  Ambang: 0.8g - 1.4g
                </span>
              </div>

              {/* Status */}
              <div className="bg-white text-slate-800 rounded-xl p-2.5 sm:p-3.5 shadow-xs border border-sky-200 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] sm:text-[11px] font-bold tracking-wider uppercase block text-slate-400">
                    STATUS
                  </span>
                  {isAlert ? (
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-500 animate-pulse shrink-0 ml-1" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 ml-1" />
                  )}
                </div>
                <div
                  className={`text-lg sm:text-2xl font-extrabold my-auto py-0.5 sm:py-1 tracking-tight ${
                    isAlert ? 'text-rose-600 font-bold' : 'text-emerald-700'
                  }`}
                >
                  {patient.status === 'Aktif' ? 'Normal' : patient.status}
                </div>
                <span className="text-[9px] sm:text-[10px] text-slate-500 font-medium block leading-tight">
                  {isAlert ? 'Tindakan Diperlukan' : 'Stabil Terpantau'}
                </span>
              </div>
            </div>
          </div>

          {/* IoT Device Status Section (Pentok di Bawah) */}
          <div className="mt-auto pt-2.5 sm:pt-4 border-t border-sky-200/80 bg-white/85 rounded-xl p-2.5 sm:p-3 border border-sky-100/80 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5 min-w-0">
                  <Radio className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>{patient.device}</span>
                </div>
              </div>
              <div className="flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md text-[11px] sm:text-xs font-bold border border-emerald-200 shrink-0">
                <BatteryCharging className="w-3.5 h-3.5 text-emerald-600" />
                <span>{patient.battery}%</span>
              </div>
            </div>
            <div className="text-[10px] sm:text-[11px] text-slate-500 flex items-center gap-1.5 flex-wrap">
              <Wifi className="w-3 h-3 text-emerald-500 shrink-0" />
              <span>Koneksi Wi-Fi:</span>
              <span className="font-semibold text-emerald-700">Terhubung Stabil ({patient.ipAddress})</span>
            </div>
          </div>
        </div>

        {/* Right Column: Orientasi Tubuh */}
        <div className="lg:col-span-6 flex flex-col h-auto lg:h-full">
          <OrientationCard
            roll={patient.roll}
            pitch={patient.pitch}
            yaw={patient.yaw}
          />
        </div>
      </div>

      {/* Spacer ekstra untuk layar ponsel agar informasi sensor paling bawah tidak tertimpa tab menu */}
      <div className="h-16 sm:h-20 md:hidden shrink-0 select-none pointer-events-none" aria-hidden="true" />
    </div>
  );
};
