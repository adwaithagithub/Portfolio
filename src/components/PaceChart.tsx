import React, { useMemo } from 'react';

interface PaceChartProps {
  samples: number[];
  targetWpm: number;
  isDark: boolean;
}

export const PaceChart: React.FC<PaceChartProps> = ({ samples, targetWpm, isDark }) => {
  const chartWidth = 420;
  const chartHeight = 108;
  const topPad = 12;

  const { hasData, targetY, linePath, areaPath, lastPoint } = useMemo(() => {
    const maxY = Math.max(
      120,
      targetWpm + 20,
      Math.ceil((Math.max(0, ...samples) + 15) / 20) * 20
    );
    const mapY = (wpm: number) => {
      const usableH = chartHeight - topPad;
      const ratio = Math.max(0, Math.min(1, wpm / maxY));
      return Math.round((chartHeight - ratio * usableH) * 10) / 10;
    };

    const tY = mapY(targetWpm);
    if (samples.length === 0) {
      return {
        hasData: false,
        targetY: tY,
        linePath: '',
        areaPath: '',
        lastPoint: { x: 0, y: chartHeight },
      };
    }

    const values = samples.length === 1 ? [0, samples[0]] : samples;
    const stepX = chartWidth / Math.max(1, values.length - 1);
    const pts = values.map((val, idx) => ({
      x: Math.round(idx * stepX * 10) / 10,
      y: mapY(val),
    }));
    const lPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const last = pts[pts.length - 1];
    return {
      hasData: true,
      targetY: tY,
      linePath: lPath,
      areaPath: `${lPath} L ${last.x} ${chartHeight} L 0 ${chartHeight} Z`,
      lastPoint: last,
    };
  }, [samples, targetWpm]);

  const strokeColor = isDark ? '#B8C4FF' : '#00288E';
  const fillColor = isDark ? 'rgba(184, 196, 255, 0.14)' : 'rgba(0, 40, 142, 0.08)';
  const muted = isDark ? 'text-[#C4C5D5]' : 'text-[#444653]';
  const bg = isDark ? 'bg-[#1A1B22]' : 'bg-[#F4F2FC]';

  return (
    <div className="flex h-full flex-col gap-2">
      <div className="flex items-center justify-between gap-2 text-xs font-semibold">
        <span className={muted}>Pace Curve</span>
        <span className={`tabular-nums ${muted}`}>Target {targetWpm} WPM</span>
      </div>
      <div className={`relative flex min-h-[140px] flex-1 flex-col justify-center rounded-xl p-3 ${bg}`}>
        <svg
          viewBox="0 0 420 120"
          className="h-32 w-full overflow-visible"
          preserveAspectRatio="none"
          aria-label="Live WPM pace curve"
        >
          <line x1="0" y1="108" x2="420" y2="108" stroke="currentColor" strokeOpacity="0.1" strokeWidth="1" />
          <line x1="0" y1="60" x2="420" y2="60" stroke="currentColor" strokeOpacity="0.06" strokeWidth="1" />
          <line
            x1="0"
            y1={targetY}
            x2="420"
            y2={targetY}
            stroke="#F59E0B"
            strokeWidth="1.5"
            strokeDasharray="5 5"
          />
          {hasData && (
            <>
              <path d={areaPath} fill={fillColor} />
              <path
                d={linePath}
                fill="none"
                stroke={strokeColor}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx={lastPoint.x} cy={lastPoint.y} r="4" fill={strokeColor} />
            </>
          )}
        </svg>
        {!hasData && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 text-center">
            <span className={`text-xs ${muted}`}>
              Start typing to chart your speed curve against the {targetWpm} WPM target
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
