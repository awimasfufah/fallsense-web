import React, { useState } from 'react';
import { TelemetryPoint } from '../types';
import { Activity, ShieldAlert, CheckCircle2 } from 'lucide-react';

interface SVMChartProps {
  data: TelemetryPoint[];
  range: '1m' | '5m' | '1h';
  onRangeChange: (r: '1m' | '5m' | '1h') => void;
  height?: number;
  patientName?: string;
  patientId?: string;
}

export const SVMChart: React.FC<SVMChartProps> = ({
  data,
  range,
  onRangeChange,
  height = 260,
  patientName,
  patientId,
}) => {
  const [hoveredPoint, setHoveredPoint] = useState<TelemetryPoint | null>(null);

  // Fallback points if data is empty
  const points =
    data && data.length > 0
      ? data
      : [
          { time: '00:00:00', timestamp: 0, svm: 0.98, impactThreshold: 1.4, freefallThreshold: 0.8, roll: 0, pitch: 0, yaw: 0, heartRate: 72, spo2: 98 },
          { time: '00:00:02', timestamp: 1, svm: 1.01, impactThreshold: 1.4, freefallThreshold: 0.8, roll: 0, pitch: 0, yaw: 0, heartRate: 73, spo2: 97 },
        ];

  const latestPoint = points[points.length - 1];
  const currentSvm = latestPoint?.svm ?? 0.98;
  const isImpact = currentSvm >= 1.4;
  const isFreefall = currentSvm < 0.8;

  // Graph geometry
  const width = 640;
  const paddingX = 42;
  const paddingY = 32;
  const chartWidth = width - paddingX * 2;
  const chartHeight = height - paddingY * 2;

  // Scales: SVM ranges from 0.4g to 2.8g
  const minVal = 0.4;
  const maxVal = 2.8;

  const getY = (val: number) => {
    const clamped = Math.max(minVal, Math.min(maxVal, val));
    const ratio = (clamped - minVal) / (maxVal - minVal);
    return paddingY + (1 - ratio) * chartHeight;
  };

  const getX = (index: number) => {
    if (points.length <= 1) return paddingX;
    return paddingX + (index / (points.length - 1)) * chartWidth;
  };

  const impactY = getY(1.4);
  const freefallY = getY(0.8);

  // Generate SVG path string with smooth bezier curves
  let pathD = '';
  points.forEach((p, idx) => {
    const x = getX(idx);
    const y = getY(p.svm);
    if (idx === 0) {
      pathD += `M ${x} ${y}`;
    } else {
      const prevX = getX(idx - 1);
      const prevY = getY(points[idx - 1].svm);
      const cpX1 = prevX + (x - prevX) / 2;
      const cpX2 = prevX + (x - prevX) / 2;
      pathD += ` C ${cpX1} ${prevY}, ${cpX2} ${y}, ${x} ${y}`;
    }
  });

  const areaD = `${pathD} L ${getX(points.length - 1)} ${height - paddingY} L ${paddingX} ${height - paddingY} Z`;

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-sky-200 shadow-sm flex flex-col justify-between transition-all">
      {/* Header with Title and Range Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-nowrap">
            <h3 className="text-[13px] sm:text-base font-bold text-sky-950 flex items-center gap-1.5 leading-snug shrink min-w-0">
              <Activity className="w-4 h-4 text-sky-600 shrink-0" />
              <span className="truncate sm:whitespace-normal">Grafik SVM Real-Time</span>
            </h3>
            <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 font-bold text-[10px] px-2 py-0.5 rounded-full border border-emerald-200 shadow-2xs shrink-0 self-center">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              LIVE
            </span>
          </div>
          {patientName && (
            <p className="text-xs text-slate-500 font-medium">
              Pasien: <span className="text-sky-900 font-semibold">{patientName}</span> {patientId ? `(${patientId})` : ''}
            </p>
          )}
        </div>

        {/* Range Buttons (1 menit, 5 menit, 1 jam) */}
        <div className="grid grid-cols-3 sm:flex items-center gap-1 bg-sky-100/90 p-1 rounded-xl border border-sky-200/80 w-full sm:w-auto shadow-2xs">
          {(['1m', '5m', '1h'] as const).map((r) => {
            const label = r === '1m' ? '1 menit' : r === '5m' ? '5 menit' : '1 jam';
            const isActive = range === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => onRangeChange(r)}
                className={`text-center px-3 py-1.5 sm:py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-sky-600 text-white shadow-xs font-bold'
                    : 'text-sky-800 hover:bg-sky-200/60'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Real-time Status and Metric Badges */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-2.5 text-xs">
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
          <div className="flex items-center justify-between sm:justify-start gap-1.5 bg-amber-50 text-amber-900 px-2.5 py-1.5 rounded-lg border border-amber-200 font-mono font-bold">
            <span className="text-[11px] font-sans font-semibold text-slate-600">SVM Terkini:</span>
            <span className={isImpact ? 'text-rose-600 font-black' : isFreefall ? 'text-amber-600 font-bold' : 'text-slate-900 font-bold'}>
              {currentSvm.toFixed(2)} g
            </span>
          </div>
          <div
            className={`flex items-center justify-between sm:justify-start gap-1 text-[11px] font-bold px-2 py-1.5 rounded-lg border ${
              isImpact
                ? 'bg-rose-100 text-rose-800 border-rose-300 animate-pulse'
                : isFreefall
                ? 'bg-amber-100 text-amber-800 border-amber-300'
                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
            }`}
          >
            {isImpact ? (
              <>
                <ShieldAlert className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                <span className="truncate">Impact (≥ 1.4g)</span>
              </>
            ) : isFreefall ? (
              <>
                <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="truncate">Freefall (&lt; 0.8g)</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">Normal (0.8 - 1.4g)</span>
              </>
            )}
          </div>
        </div>
        <div className="text-[11px] text-slate-400 hidden sm:block text-right">
          Sensor: MPU-9250 (3-Axis Accelerometer)
        </div>
      </div>

      {/* SVG Canvas Area */}
      <div className="relative w-full overflow-hidden select-none bg-slate-50/50 rounded-xl border border-slate-100 p-1">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto drop-shadow-xs"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="svmGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Background grid lines */}
          <line
            x1={paddingX}
            y1={paddingY}
            x2={width - paddingX}
            y2={paddingY}
            stroke="#94a3b8"
            strokeDasharray="2 4"
            strokeOpacity="0.3"
          />
          <line
            x1={paddingX}
            y1={height - paddingY}
            x2={width - paddingX}
            y2={height - paddingY}
            stroke="#94a3b8"
            strokeDasharray="2 4"
            strokeOpacity="0.3"
          />

          {/* Area fill */}
          <path d={areaD} fill="url(#svmGradient)" />

          {/* Threshold: 1.4g Impact Line (Red Dashed) */}
          <line
            x1={paddingX}
            y1={impactY}
            x2={width - paddingX}
            y2={impactY}
            stroke="#ef4444"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            opacity="0.75"
          />

          {/* Threshold: 0.8g Freefall Line (Blue Dashed) */}
          <line
            x1={paddingX}
            y1={freefallY}
            x2={width - paddingX}
            y2={freefallY}
            stroke="#3b82f6"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            opacity="0.75"
          />

          {/* Wave line */}
          <path
            d={pathD}
            fill="none"
            stroke={isImpact ? '#ef4444' : '#0284c7'}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Threshold Badges with Opaque Pill Backgrounds placed cleanly on right edge */}
          <g>
            <rect
              x={width - paddingX - 170}
              y={impactY - 18}
              width="168"
              height="16"
              rx="4"
              fill="#ffffff"
              stroke="#fca5a5"
              strokeWidth="1"
              opacity="0.95"
            />
            <text
              x={width - paddingX - 86}
              y={impactY - 6}
              fill="#dc2626"
              fontSize="9"
              fontWeight="bold"
              textAnchor="middle"
            >
              1.4g – Ambang Impact Jatuh
            </text>
          </g>

          <g>
            <rect
              x={width - paddingX - 160}
              y={freefallY + 3}
              width="158"
              height="16"
              rx="4"
              fill="#ffffff"
              stroke="#bfdbfe"
              strokeWidth="1"
              opacity="0.95"
            />
            <text
              x={width - paddingX - 81}
              y={freefallY + 15}
              fill="#2563eb"
              fontSize="9"
              fontWeight="bold"
              textAnchor="middle"
            >
              0.8g – Ambang Freefall
            </text>
          </g>

          {/* Data point dots */}
          {points.map((pt, i) => {
            const cx = getX(i);
            const cy = getY(pt.svm);
            const isPtAlert = pt.svm >= 1.4;
            const isLast = i === points.length - 1;
            const showDot = isPtAlert || isLast || i % 4 === 0;
            if (!showDot) return null;

            return (
              <g key={i}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={isLast ? 6 : isPtAlert ? 5 : 3.5}
                  fill={isPtAlert ? '#ef4444' : isLast ? '#0284c7' : '#38bdf8'}
                  stroke="white"
                  strokeWidth="2"
                  className="cursor-pointer transition-transform hover:scale-150"
                  onMouseEnter={() => setHoveredPoint(pt)}
                  onMouseLeave={() => setHoveredPoint(null)}
                />
                {isLast && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r="10"
                    fill="none"
                    stroke={isPtAlert ? '#ef4444' : '#0284c7'}
                    strokeWidth="1.5"
                    className="animate-ping opacity-75"
                  />
                )}
              </g>
            );
          })}
        </svg>

        {/* Hover Tooltip */}
        {hoveredPoint && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-slate-900/95 text-white text-[11px] px-3.5 py-1.5 rounded-lg shadow-lg pointer-events-none flex items-center gap-3 z-10 backdrop-blur-xs border border-slate-700">
            <span>
              Waktu: <b className="font-mono text-sky-300">{hoveredPoint.time}</b>
            </span>
            <span>
              SVM:{' '}
              <b
                className={
                  hoveredPoint.svm >= 1.4
                    ? 'text-rose-400 font-bold'
                    : hoveredPoint.svm < 0.8
                    ? 'text-amber-400 font-bold'
                    : 'text-emerald-400 font-bold'
                }
              >
                {hoveredPoint.svm.toFixed(2)}g
              </b>
            </span>
            <span>HR: {hoveredPoint.heartRate} bpm</span>
            <span>SpO2: {hoveredPoint.spo2}%</span>
          </div>
        )}
      </div>

      {/* Axis Footer */}
      <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono mt-2 pt-2 border-t border-slate-100">
        <span>Mulai: {points[0]?.time || '00:00:00'}</span>
        <span className="hidden sm:inline">Ambang Batas: Freefall 0.8g | Impact 1.4g</span>
        <span>Terkini: {latestPoint?.time || 'Real-Time'}</span>
      </div>
    </div>
  );
};
