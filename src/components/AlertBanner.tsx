import React from 'react';
import { AlertTriangle, CheckCircle2, HeartPulse } from 'lucide-react';
import { NotificationItem } from '../types';

interface AlertBannerProps {
  alert: NotificationItem | null;
  onConfirm: (alertId: string) => void;
}

export const AlertBanner: React.FC<AlertBannerProps> = ({ alert, onConfirm }) => {
  if (!alert) return null;

  const isFall = alert.type === 'Jatuh';
  const alertLabel = isFall ? 'Kejadian Jatuh Terdeteksi' : 'Anomali Tanda Vital Terdeteksi';
  const AlertIcon = isFall ? AlertTriangle : HeartPulse;

  return (
    <div className="w-full bg-white border-2 border-rose-500 rounded-2xl p-3.5 sm:p-4 shadow-sm mb-5 animate-pulse">
      {/* Mobile view (< sm) */}
      <div className="sm:hidden flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping" />
            <div className="w-6 h-6 rounded-full bg-rose-100 flex items-center justify-center text-rose-600 shrink-0">
              <AlertIcon className="w-3.5 h-3.5" />
            </div>
            <span className="font-extrabold text-rose-600 text-xs tracking-tight">
              {alertLabel}!
            </span>
          </div>
          <span className="text-[11px] font-mono font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
            {alert.time} {alert.time.includes('WIB') ? '' : 'WIB'}
          </span>
        </div>
        <div className="text-xs text-slate-700 space-y-0.5 pl-1">
          <div className="font-bold text-slate-900 text-sm">
            {alert.patientName}{' '}
            <span className="text-xs font-normal text-slate-500 font-mono">({alert.patientId})</span>
          </div>
          <div className="text-[11px] text-slate-600 flex items-center gap-1.5 flex-wrap mt-0.5">
            <span className="font-bold text-rose-600">
              {isFall
                ? `SVM ${alert.svm ? alert.svm.toFixed(2).replace('.', ',') : '2,41'}g (Batas 1,4g)`
                : alert.type === 'SpO2'
                  ? `SpO2 ${alert.spo2 ?? '-'}% (di bawah batas normal)`
                  : `Detak jantung ${alert.heartRate ?? '-'} BPM (di atas batas normal)`}
            </span>
          </div>
        </div>
        <button
          onClick={() => onConfirm(alert.id)}
          className="w-full mt-1 py-2 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white text-xs font-bold rounded-xl shadow transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Konfirmasi Penanganan</span>
        </button>
      </div>

      {/* Tablet & Desktop view (>= sm) */}
      <div className="hidden sm:flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping" />
            <div className="w-7 h-7 rounded-full bg-rose-100 flex items-center justify-center text-rose-600 shrink-0">
              <AlertIcon className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xs md:text-sm text-slate-800 min-w-0">
            <span className="font-bold text-rose-600 mr-1.5">{alertLabel}</span>
            <span className="text-slate-400 mx-1">•</span>
            <span className="font-bold text-slate-900">
              {alert.patientName} ({alert.patientId})
            </span>
            <span className="text-slate-400 mx-1">•</span>
            <span className="font-semibold text-rose-700">
              SVM {alert.svm ? alert.svm.toFixed(2).replace('.', ',') : '2,41'}g
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs font-mono font-bold text-slate-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md tracking-wider">
            {alert.time} {alert.time.includes('WIB') ? '' : 'WIB'}
          </span>
          <button
            onClick={() => onConfirm(alert.id)}
            className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white text-xs font-bold rounded-xl shadow transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Konfirmasi</span>
          </button>
        </div>
      </div>
    </div>
  );
};
