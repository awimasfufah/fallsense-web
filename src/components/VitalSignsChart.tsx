import React, { useState } from 'react';
import { TelemetryPoint } from '../types';
import { Heart, Droplets, Activity } from 'lucide-react';

interface VitalSignsChartProps {
  data: TelemetryPoint[];
  range: '1m' | '5m' | '1h';
  onRangeChange: (r: '1m' | '5m' | '1h') => void;
  height?: number;
  patientName?: string;
  patientId?: string;
}

export const VitalSignsChart: React.FC<VitalSignsChartProps> = ({
  data,
  range,
  onRangeChange,
  height = 260,
  patientName,
  patientId,
}) => {
  const [activeMetric, setActiveMetric] = useState<'both' | 'bpm' | 'spo2'>('both');
  const [hoveredPoint, setHoveredPoint] = useState<TelemetryPoint | null>(null);

  const points =
    data && data.length > 0
      ? data
      : [
          { time: '00:00:00', timestamp: 0, svm: 0.98, impactThreshold: 1.4, freefallThreshold: 0.8, roll: 0, pitch: 0, yaw: 0, heartRate: 72, spo2: 98 },
          { time: '00:00:02', timestamp: 1, svm: 1.01, impactThreshold: 1.4, freefallThreshold: 0.8, roll: 0, pitch: 0, yaw: 0, heartRate: 74, spo2: 97 },
        ];

  const latestPoint = points[points.length - 1];
  const currentHr = latestPoint?.heartRate || 74;
  const currentSpo2 = latestPoint?.spo2 || 98;
  const isHrAbnormal = currentHr < 60 || currentHr > 100;
  const isSpo2Abnormal = currentSpo2 < 95;

  const width = 640;
  const paddingX = 42;
  const paddingY = 32;
  const chartWidth = width - paddingX * 2;
  const chartHeight = height - paddingY * 2;

  // BPM Scale (50 to 130 BPM)
  const minBpm = 50;
  const maxBpm = 130;
  const getBpmY = (val: number) => {
    const clamped = Math.max(minBpm, Math.min(maxBpm, val));
    const ratio = (clamped - minBpm) / (maxBpm - minBpm);
    return paddingY + (1 - ratio) * chartHeight;
  };

  // SpO2 Scale (88% to 100%)
  const minSpo2 = 88;
  const maxSpo2 = 100;
  const getSpo2Y = (val: number) => {
    const clamped = Math.max(minSpo2, Math.min(maxSpo2, val));
    const ratio = (clamped - minSpo2) / (maxSpo2 - minSpo2);
    return paddingY + (1 - ratio) * chartHeight;
  };

  const getX = (index: number) => {
    if (points.length <= 1) return paddingX;
    return paddingX + (index / (points.length - 1)) * chartWidth;
  };

  // Build SVG Paths for BPM
  let pathBpm = '';
  points.forEach((p, idx) => {
    const x = getX(idx);
    const y = getBpmY(p.heartRate || 72);
    if (idx === 0) pathBpm += `M ${x} ${y}`;
    else {
      const prevX = getX(idx - 1);
      const prevY = getBpmY(points[idx - 1].heartRate || 72);
      const cpX = prevX + (x - prevX) / 2;
      pathBpm += ` C ${cpX} ${prevY}, ${cpX} ${y}, ${x} ${y}`;
    }
  });

  // Build SVG Paths for SpO2
  let pathSpo2 = '';
  points.forEach((p, idx) => {
    const x = getX(idx);
    const y = getSpo2Y(p.spo2 || 98);
    if (idx === 0) pathSpo2 += `M ${x} ${y}`;
    else {
      const prevX = getX(idx - 1);
      const prevY = getSpo2Y(points[idx - 1].spo2 || 98);
      const cpX = prevX + (x - prevX) / 2;
      pathSpo2 += ` C ${cpX} ${prevY}, ${cpX} ${y}, ${x} ${y}`;
    }
  });

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-sky-200 shadow-sm flex flex-col justify-between transition-all">
      {/* Header with Title and Range Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-nowrap">
            <h3 className="text-[13px] sm:text-base font-bold text-sky-950 flex items-center gap-1.5 leading-snug shrink min-w-0">
              <Activity className="w-4 h-4 text-rose-500 shrink-0" />
              <span className="truncate sm:whitespace-normal">Grafik Detak Jantung (BPM) & SpO2 Real-Time</span>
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

      {/* Metric Selector and Real-Time Badges */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3">
        {/* Metric Badges */}
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 text-xs w-full sm:w-auto">
          <div className={`flex items-center justify-between sm:justify-start gap-1.5 px-2.5 py-1.5 rounded-lg border font-mono ${
            isHrAbnormal ? 'bg-rose-50 border-rose-300 text-rose-800 animate-pulse' : 'bg-slate-50 border-slate-200 text-slate-800'
          }`}>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
              <span className="font-sans font-semibold text-slate-600 text-[11px] sm:text-xs">Detak Jantung:</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="font-bold text-rose-600">{currentHr} BPM</span>
              {isHrAbnormal && <span className="text-[9px] font-bold text-rose-700 bg-rose-200 px-1 rounded">Anomali</span>}
            </div>
          </div>

          <div className={`flex items-center justify-between sm:justify-start gap-1.5 px-2.5 py-1.5 rounded-lg border font-mono ${
            isSpo2Abnormal ? 'bg-amber-50 border-amber-300 text-amber-800 animate-pulse' : 'bg-slate-50 border-slate-200 text-slate-800'
          }`}>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500 shrink-0" />
              <span className="font-sans font-semibold text-slate-600 text-[11px] sm:text-xs">SpO2:</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="font-bold text-sky-600">{currentSpo2}%</span>
              {isSpo2Abnormal && <span className="text-[9px] font-bold text-amber-700 bg-amber-200 px-1 rounded">&lt;95%</span>}
            </div>
          </div>
        </div>

        {/* Metric Selector Toggle (Semua / BPM / SpO2) */}
        <div className="grid grid-cols-3 sm:flex items-center gap-1 bg-slate-100 p-1 sm:p-0.5 rounded-lg text-xs font-semibold w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setActiveMetric('both')}
            className={`text-center px-2.5 py-1.5 sm:py-1 rounded-md transition-all cursor-pointer ${
              activeMetric === 'both' ? 'bg-white text-slate-800 shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            Semua
          </button>
          <button
            type="button"
            onClick={() => setActiveMetric('bpm')}
            className={`text-center px-2.5 py-1.5 sm:py-1 rounded-md transition-all cursor-pointer flex items-center justify-center gap-1 ${
              activeMetric === 'bpm' ? 'bg-rose-500 text-white shadow-2xs font-bold' : 'text-rose-600 hover:bg-rose-50'
            }`}
          >
            <Heart className="w-3 h-3 shrink-0" />
            <span>BPM</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveMetric('spo2')}
            className={`text-center px-2.5 py-1.5 sm:py-1 rounded-md transition-all cursor-pointer flex items-center justify-center gap-1 ${
              activeMetric === 'spo2' ? 'bg-sky-600 text-white shadow-2xs font-bold' : 'text-sky-700 hover:bg-sky-50'
            }`}
          >
            <Droplets className="w-3 h-3 shrink-0" />
            <span>SpO2</span>
          </button>
        </div>
      </div>

      {/* SVG Canvas Area */}
      <div className="relative w-full overflow-hidden select-none bg-slate-50/50 rounded-xl border border-slate-100 p-1">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto drop-shadow-xs"
          preserveAspectRatio="none"
        >
          {/* Background grid lines */}
          <line
            x1={paddingX}
            y1={paddingY}
            x2={width - paddingX}
            y2={paddingY}
            stroke="#cbd5e1"
            strokeDasharray="3 3"
            strokeOpacity="0.6"
          />
          <line
            x1={paddingX}
            y1={height / 2}
            x2={width - paddingX}
            y2={height / 2}
            stroke="#cbd5e1"
            strokeDasharray="3 3"
            strokeOpacity="0.6"
          />
          <line
            x1={paddingX}
            y1={height - paddingY}
            x2={width - paddingX}
            y2={height - paddingY}
            stroke="#cbd5e1"
            strokeDasharray="3 3"
            strokeOpacity="0.6"
          />

          {/* Detak Jantung (BPM) Line */}
          {(activeMetric === 'both' || activeMetric === 'bpm') && (
            <path
              d={pathBpm}
              fill="none"
              stroke="#e11d48"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* SpO2 Line */}
          {(activeMetric === 'both' || activeMetric === 'spo2') && (
            <path
              d={pathSpo2}
              fill="none"
              stroke="#0284c7"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Critical Threshold line for BPM Upper Safe (100 BPM) */}
          {(activeMetric === 'both' || activeMetric === 'bpm') && (
            <g>
              <line
                x1={paddingX}
                y1={getBpmY(100)}
                x2={width - paddingX}
                y2={getBpmY(100)}
                stroke="#fb7185"
                strokeDasharray="4 4"
                strokeWidth="1.2"
                opacity="0.75"
              />
              <rect
                x={paddingX + 4}
                y={getBpmY(100) - 17}
                width="164"
                height="15"
                rx="4"
                fill="#ffffff"
                stroke="#fca5a5"
                strokeWidth="1"
                opacity="0.95"
              />
              <text
                x={paddingX + 86}
                y={getBpmY(100) - 6}
                fill="#e11d48"
                fontSize="9"
                fontWeight="bold"
                textAnchor="middle"
              >
                100 BPM (Batas Atas Normal)
              </text>
            </g>
          )}

          {/* Critical Threshold line for SpO2 Min Safe (95%) */}
          {(activeMetric === 'both' || activeMetric === 'spo2') && (
            <g>
              <line
                x1={paddingX}
                y1={getSpo2Y(95)}
                x2={width - paddingX}
                y2={getSpo2Y(95)}
                stroke="#0ea5e9"
                strokeDasharray="4 4"
                strokeWidth="1.2"
                opacity="0.75"
              />
              <rect
                x={width - paddingX - 164}
                y={getSpo2Y(95) + 3}
                width="160"
                height="15"
                rx="4"
                fill="#ffffff"
                stroke="#7dd3fc"
                strokeWidth="1"
                opacity="0.95"
              />
              <text
                x={width - paddingX - 84}
                y={getSpo2Y(95) + 14}
                fill="#0284c7"
                fontSize="9"
                fontWeight="bold"
                textAnchor="middle"
              >
                95% SpO2 (Batas Minimal)
              </text>
            </g>
          )}

          {/* Data Points and End Markers */}
          {points.map((pt, i) => {
            const cx = getX(i);
            const cyBpm = getBpmY(pt.heartRate || 72);
            const cySpo2 = getSpo2Y(pt.spo2 || 98);
            const isLast = i === points.length - 1;
            const showDot = isLast || i % 5 === 0;
            if (!showDot) return null;

            return (
              <g key={i}>
                {(activeMetric === 'both' || activeMetric === 'bpm') && (
                  <circle
                    cx={cx}
                    cy={cyBpm}
                    r={isLast ? 5.5 : 3.5}
                    fill="#e11d48"
                    stroke="#fff"
                    strokeWidth="2"
                    className="cursor-pointer transition-transform hover:scale-150"
                    onMouseEnter={() => setHoveredPoint(pt)}
                    onMouseLeave={() => setHoveredPoint(null)}
                  />
                )}
                {(activeMetric === 'both' || activeMetric === 'spo2') && (
                  <circle
                    cx={cx}
                    cy={cySpo2}
                    r={isLast ? 5.5 : 3.5}
                    fill="#0284c7"
                    stroke="#fff"
                    strokeWidth="2"
                    className="cursor-pointer transition-transform hover:scale-150"
                    onMouseEnter={() => setHoveredPoint(pt)}
                    onMouseLeave={() => setHoveredPoint(null)}
                  />
                )}
              </g>
            );
          })}

          {/* Pulse animation on latest points */}
          {points.length > 0 && (activeMetric === 'both' || activeMetric === 'bpm') && (
            <circle
              cx={getX(points.length - 1)}
              cy={getBpmY(currentHr)}
              r="10"
              fill="none"
              stroke="#e11d48"
              strokeWidth="1.5"
              className="animate-ping opacity-75"
            />
          )}

          {points.length > 0 && (activeMetric === 'both' || activeMetric === 'spo2') && (
            <circle
              cx={getX(points.length - 1)}
              cy={getSpo2Y(currentSpo2)}
              r="10"
              fill="none"
              stroke="#0284c7"
              strokeWidth="1.5"
              className="animate-ping opacity-75"
            />
          )}
        </svg>

        {/* Hover Tooltip */}
        {hoveredPoint && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-slate-900/95 text-white text-[11px] px-3.5 py-1.5 rounded-lg shadow-lg pointer-events-none flex items-center gap-3 z-10 backdrop-blur-xs border border-slate-700">
            <span>
              Waktu: <b className="font-mono text-sky-300">{hoveredPoint.time}</b>
            </span>
            <span className="flex items-center gap-1 text-rose-300">
              <Heart className="w-3 h-3" />
              <b>{hoveredPoint.heartRate} BPM</b>
            </span>
            <span className="flex items-center gap-1 text-sky-300">
              <Droplets className="w-3 h-3" />
              <b>{hoveredPoint.spo2}% SpO2</b>
            </span>
          </div>
        )}
      </div>

      {/* Axis Footer */}
      <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono mt-2 pt-2 border-t border-slate-100">
        <span>Mulai: {points[0]?.time || '00:00:00'}</span>
        <span className="hidden sm:inline">Sensor: MAX30102 Oksimetri Optik PPG</span>
        <span>Terkini: {latestPoint?.time || 'Real-Time'}</span>
      </div>
    </div>
  );
};
