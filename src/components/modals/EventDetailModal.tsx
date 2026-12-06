import React from 'react';
import { EventLog } from '../../types';
import {
  X,
  AlertTriangle,
  Heart,
  CheckCircle2,
  Clock,
} from 'lucide-react';

interface EventDetailModalProps {
  event: EventLog | null;
  onClose: () => void;
  onConfirm: (id: string) => void;
}

export const EventDetailModal: React.FC<EventDetailModalProps> = ({
  event,
  onClose,
  onConfirm,
}) => {
  if (!event) return null;

  const isFall = event.type === 'Jatuh';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                isFall ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'
              }`}
            >
              {isFall ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <Heart className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">
                Detail Kejadian #{event.id}
              </h3>
              <p className="text-xs text-slate-400">
                Laporan telemetri sensor keselamatan lansia
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="mt-5 space-y-4 text-xs md:text-sm">
          {/* Patient Card */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center font-bold text-slate-700">
                {event.patientInitials}
              </div>
              <div>
                <h4 className="font-bold text-slate-900">{event.patientName}</h4>
                <p className="text-xs text-slate-500 font-mono">
                  ID: {event.patientId}
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs font-mono font-bold text-slate-700 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                {event.time} WIB
              </span>
            </div>
          </div>

          {/* Incident Telemetry Metrics */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-400">
                JENIS KEJADIAN
              </span>
              <div
                className={`font-bold mt-1 ${
                  isFall ? 'text-rose-600' : 'text-amber-600'
                }`}
              >
                {event.type}
              </div>
            </div>
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-400">
                NILAI PUNCAK SVM
              </span>
              <div className="font-mono font-extrabold text-slate-800 mt-1">
                {event.svm.toFixed(2)} g
              </div>
            </div>
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-400">
                KEPARAHAN
              </span>
              <div
                className={`font-bold mt-1 ${
                  event.severity === 'Kritis' ? 'text-rose-600' : 'text-amber-600'
                }`}
              >
                {event.severity}
              </div>
            </div>
          </div>

          {/* Time */}
          <div className="bg-slate-50 p-3.5 sm:p-4 rounded-2xl border border-slate-200">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                Waktu Kejadian:
              </span>
              <span className="font-mono font-semibold text-slate-700">
                {event.date} • {event.time} WIB
              </span>
            </div>
          </div>

          {/* Confirmation Status */}
          <div className="p-3 rounded-xl bg-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Status Konfirmasi:</span>
            {event.confirmed ? (
              <span className="font-semibold text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Dikonfirmasi oleh {event.confirmedBy || 'Admin'} ({event.confirmedAt || 'OK'})
              </span>
            ) : (
              <span className="font-semibold text-rose-600">
                Belum dikonfirmasi perawat/admin
              </span>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            Tutup
          </button>
          {!event.confirmed && (
            <button
              type="button"
              onClick={() => {
                onConfirm(event.id);
                onClose();
              }}
              className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-md transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Konfirmasi & Tangani
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
