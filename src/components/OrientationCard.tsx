import React from 'react';
import { Compass, ShieldCheck, Activity, Gauge, Cpu } from 'lucide-react';

interface OrientationCardProps {
  roll: number;
  pitch: number;
  yaw: number;
}

export const OrientationCard: React.FC<OrientationCardProps> = ({ roll, pitch, yaw }) => {
  // Normalize percentage for visual level bars (-90 to +90 deg range)
  const getPercent = (deg: number) => {
    const clamped = Math.max(-90, Math.min(90, deg));
    return Math.round(((clamped + 90) / 180) * 100);
  };

  const formatSign = (val: number) => {
    return val > 0 ? `+${val}` : `${val}`;
  };

  // Estimasi postur tubuh berdasarkan sudut roll dan pitch
  const getPosture = () => {
    if (Math.abs(roll) > 55) {
      return {
        label: roll > 0 ? 'Miring ke Kanan' : 'Miring ke Kiri',
        status: 'Perhatian',
        color: 'text-amber-700 bg-amber-50 border-amber-200',
      };
    }
    if (pitch > 50) {
      return {
        label: 'Tengkurap (Prone)',
        status: 'Perhatian',
        color: 'text-amber-700 bg-amber-50 border-amber-200',
      };
    }
    if (pitch < -50) {
      return {
        label: 'Terlentang (Supine)',
        status: 'Normal',
        color: 'text-sky-700 bg-sky-50 border-sky-200',
      };
    }
    if (Math.abs(roll) < 30 && Math.abs(pitch) < 35) {
      return {
        label: 'Tegak / Duduk Normal',
        status: 'Normal',
        color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
      };
    }
    return {
      label: 'Sedang Bergerak',
      status: 'Normal',
      color: 'text-slate-700 bg-slate-50 border-slate-200',
    };
  };

  const posture = getPosture();

  return (
    <div className="bg-[#e0f2fe]/90 rounded-2xl p-3.5 sm:p-5 md:p-6 border border-sky-200/90 shadow-sm flex flex-col justify-between h-auto lg:h-full">
      <div className="flex flex-col flex-1 justify-between">
        {/* Header - Responsif untuk Mode HP & Desktop */}
        <div className="flex flex-col gap-2.5 sm:gap-3">
          <div className="flex items-center justify-between gap-2.5 sm:gap-3">
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base md:text-lg font-bold text-sky-950 tracking-tight leading-tight">
                Orientasi Tubuh (Filter Komplementer)
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-500 font-medium mt-0.5">
                Estimasi Sudut 3-Axis & Posisi Tubuh Pasien
              </p>
            </div>
            <span className="flex items-center gap-1.5 text-[10px] sm:text-xs text-sky-800 font-bold bg-white px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg border border-sky-200 shadow-2xs shrink-0">
              <Compass className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span>MPU-9250 IMU</span>
            </span>
          </div>

          {/* Posture Bar Indicator */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-sky-200/70">
            <span className="text-[10px] sm:text-[11px] text-sky-900 font-bold whitespace-nowrap shrink-0 flex items-center gap-1">
              <Activity className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span>Estimasi Postur:</span>
            </span>
            <span
              className={`text-[11px] sm:text-xs font-bold px-2.5 py-0.5 sm:py-1 rounded-xl border ${posture.color}`}
            >
              {posture.label}
            </span>
          </div>
        </div>

        {/* 3 Angle Gauges: ROLL, PITCH, YAW - Rapi & Simetris di HP */}
        <div className="grid grid-cols-3 gap-1.5 sm:gap-3 md:gap-3.5 my-2.5 sm:my-4 flex-1 items-stretch">
          {/* ROLL (X) */}
          <div className="bg-white rounded-xl p-2 sm:p-3.5 text-center border border-sky-100 shadow-xs flex flex-col justify-between">
            <div>
              <span className="text-[9px] sm:text-[11px] font-bold text-slate-600 tracking-wider block">
                ROLL (X)
              </span>
              <span className="text-[8px] sm:text-[9px] text-slate-400 font-medium block leading-tight mt-0.5">
                Kemiringan Kiri/Kanan
              </span>
            </div>
            <div className="text-base sm:text-2xl md:text-3xl font-extrabold text-slate-800 my-auto py-0.5 sm:py-1 font-mono tabular-nums">
              {formatSign(roll)}
              <span className="text-[9px] sm:text-xs text-slate-400 font-normal ml-0.5">°</span>
            </div>
            <div>
              <div className="w-full bg-slate-100 rounded-full h-1.5 sm:h-2 overflow-hidden">
                <div
                  className="bg-blue-600 h-full rounded-full transition-all duration-300"
                  style={{ width: `${getPercent(roll)}%` }}
                />
              </div>
              <span className="text-[8px] sm:text-[9px] text-slate-400 font-mono mt-0.5 sm:mt-1 block">
                -90° s/d +90°
              </span>
            </div>
          </div>

          {/* PITCH (Y) */}
          <div className="bg-white rounded-xl p-2 sm:p-3.5 text-center border border-sky-100 shadow-xs flex flex-col justify-between">
            <div>
              <span className="text-[9px] sm:text-[11px] font-bold text-slate-600 tracking-wider block">
                PITCH (Y)
              </span>
              <span className="text-[8px] sm:text-[9px] text-slate-400 font-medium block leading-tight mt-0.5">
                Kemiringan Maju/Mundur
              </span>
            </div>
            <div className="text-base sm:text-2xl md:text-3xl font-extrabold text-slate-800 my-auto py-0.5 sm:py-1 font-mono tabular-nums">
              {formatSign(pitch)}
              <span className="text-[9px] sm:text-xs text-slate-400 font-normal ml-0.5">°</span>
            </div>
            <div>
              <div className="w-full bg-slate-100 rounded-full h-1.5 sm:h-2 overflow-hidden">
                <div
                  className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${getPercent(pitch)}%` }}
                />
              </div>
              <span className="text-[8px] sm:text-[9px] text-slate-400 font-mono mt-0.5 sm:mt-1 block">
                -90° s/d +90°
              </span>
            </div>
          </div>

          {/* YAW (Z) */}
          <div className="bg-white rounded-xl p-2 sm:p-3.5 text-center border border-sky-100 shadow-xs flex flex-col justify-between">
            <div>
              <span className="text-[9px] sm:text-[11px] font-bold text-slate-600 tracking-wider block">
                YAW (Z)
              </span>
              <span className="text-[8px] sm:text-[9px] text-slate-400 font-medium block leading-tight mt-0.5">
                Rotasi Arah Hadap
              </span>
            </div>
            <div className="text-base sm:text-2xl md:text-3xl font-extrabold text-slate-800 my-auto py-0.5 sm:py-1 font-mono tabular-nums">
              {formatSign(yaw)}
              <span className="text-[9px] sm:text-xs text-slate-400 font-normal ml-0.5">°</span>
            </div>
            <div>
              <div className="w-full bg-slate-100 rounded-full h-1.5 sm:h-2 overflow-hidden">
                <div
                  className="bg-amber-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${getPercent(yaw)}%` }}
                />
              </div>
              <span className="text-[8px] sm:text-[9px] text-slate-400 font-mono mt-0.5 sm:mt-1 block">
                -90° s/d +90°
              </span>
            </div>
          </div>
        </div>

        {/* Algorithm complementary details chip */}
        <div className="bg-white/70 rounded-xl p-2 sm:p-3 border border-sky-200/60 mb-2.5 sm:mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2 text-[10px] sm:text-xs text-slate-600">
          <div className="flex items-center gap-1.5 min-w-0">
            <Cpu className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span className="font-semibold text-sky-950">Fusi Sensor:</span>
            <span className="text-slate-600">Filter Komplementer (α = 0.98)</span>
          </div>
          <div className="flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold text-emerald-700 shrink-0 self-end sm:self-auto">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Presisi Tinggi</span>
          </div>
        </div>
      </div>

      {/* Sensor Calibration & Status Section (Pentok di Bawah sejajar dengan Kartu Pasien) */}
      <div className="mt-auto pt-2.5 sm:pt-4 border-t border-sky-200/80 bg-white/85 rounded-xl p-2.5 sm:p-3 border border-sky-100/80 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5 min-w-0">
              <Compass className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span>MPU-9250 9-Axis MotionTracking</span>
            </div>
          </div>
          <div className="flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md text-[11px] sm:text-xs font-bold border border-emerald-200 shrink-0">
            <Gauge className="w-3.5 h-3.5 text-emerald-600" />
            <span>100 Hz</span>
          </div>
        </div>
        <div className="text-[10px] sm:text-[11px] text-slate-500 flex items-center gap-1.5 flex-wrap">
          <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0" />
          <span>Status Sensor IMU:</span>
          <span className="font-semibold text-emerald-700">Terkalibrasi Otomatis (Latensi &lt;10ms)</span>
        </div>
      </div>
    </div>
  );
};
