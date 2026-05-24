import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { AcademyLessonCompositionProps } from '../../services/academyRemotionRegistry';

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

const formatPct = (value: number) => `${Math.round(value * 100)}%`;

export const AcademyLessonComposition: React.FC<AcademyLessonCompositionProps> = ({
  title,
  concepts,
  activeConcept,
  dataMode,
  tool,
  stock,
  strike,
  dte,
  volatility,
  optionType,
  latestEventSummary,
  selectedChartPointLabel,
  interactionCount,
  acceptanceCriteria,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const intro = spring({ frame, fps, config: { damping: 180 } });
  const sweep = interpolate(frame, [0, 4 * fps], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const moneyness = optionType === 'call'
    ? (stock - strike) / Math.max(strike, 1)
    : (strike - stock) / Math.max(strike, 1);
  const intrinsicWeight = clamp01(0.35 + moneyness * 2);
  const timeWeight = clamp01(dte / 120);
  const volWeight = clamp01(volatility / 1.2);
  const rows = [
    { label: 'Intrinsic', value: intrinsicWeight, color: '#10b981' },
    { label: 'Time', value: timeWeight, color: '#f59e0b' },
    { label: 'Volatility', value: volWeight, color: '#06b6d4' },
  ];

  return (
    <AbsoluteFill
      style={{
        background: '#020617',
        color: 'white',
        fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
        padding: 52,
      }}
    >
      <div style={{ opacity: intro, transform: `translateY(${(1 - intro) * 24}px)` }}>
        <div style={{ color: '#67e8f9', fontSize: 18, fontWeight: 800, letterSpacing: 0, textTransform: 'uppercase' }}>
          {tool} · {dataMode}
        </div>
        <div style={{ marginTop: 10, fontSize: 42, fontWeight: 900, lineHeight: 1.05 }}>
          {title}
        </div>
        <div style={{ marginTop: 18, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {concepts.slice(0, 4).map((concept) => (
            <div
              key={concept}
              style={{
                border: '1px solid rgba(148, 163, 184, 0.28)',
                background: 'rgba(15, 23, 42, 0.92)',
                borderRadius: 8,
                padding: '8px 12px',
                color: '#cbd5e1',
                fontSize: 18,
                fontWeight: 700,
              }}
            >
              {concept}
            </div>
          ))}
        </div>
      </div>

      <div style={{ marginTop: 46, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 36 }}>
        <div
          style={{
            border: '1px solid rgba(148, 163, 184, 0.18)',
            background: 'rgba(15, 23, 42, 0.72)',
            borderRadius: 8,
            padding: 26,
          }}
        >
          <div style={{ color: '#94a3b8', fontSize: 17, fontWeight: 800, textTransform: 'uppercase' }}>
            Market Inputs
          </div>
          <div style={{ marginTop: 22, display: 'grid', gap: 16, fontSize: 24, fontWeight: 800 }}>
            <div>Spot: ${stock.toFixed(2)}</div>
            <div>Strike: ${strike.toFixed(2)}</div>
            <div>DTE: {Math.round(dte)}</div>
            <div>IV: {formatPct(volatility)}</div>
          </div>
        </div>

        <div
          style={{
            border: '1px solid rgba(148, 163, 184, 0.18)',
            background: 'rgba(15, 23, 42, 0.72)',
            borderRadius: 8,
            padding: 26,
          }}
        >
          <div style={{ color: '#94a3b8', fontSize: 17, fontWeight: 800, textTransform: 'uppercase' }}>
            Premium Drivers
          </div>
          <div style={{ marginTop: 24, display: 'grid', gap: 18 }}>
            {rows.map((row, index) => {
              const progress = clamp01(sweep - index * 0.12);
              return (
                <div key={row.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 800 }}>
                    <span>{row.label}</span>
                    <span style={{ color: row.color }}>{formatPct(row.value)}</span>
                  </div>
                  <div style={{ marginTop: 8, height: 14, borderRadius: 999, background: '#0f172a', overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${row.value * progress * 100}%`,
                        borderRadius: 999,
                        background: row.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div
        style={{
          marginTop: 28,
          border: '1px solid rgba(34, 211, 238, 0.2)',
          background: 'rgba(8, 47, 73, 0.34)',
          borderRadius: 8,
          padding: 22,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 24,
        }}
      >
        <div>
          <div style={{ color: '#67e8f9', fontSize: 16, fontWeight: 900, textTransform: 'uppercase' }}>
            Learning Context
          </div>
          <div style={{ marginTop: 12, display: 'grid', gap: 8, color: '#cbd5e1', fontSize: 18, fontWeight: 750 }}>
            <div>Active concept: {activeConcept}</div>
            <div>Interactions: {interactionCount}</div>
            {selectedChartPointLabel && <div>Selected point: {selectedChartPointLabel}</div>}
            {latestEventSummary && <div>Latest: {latestEventSummary}</div>}
          </div>
        </div>
        <div>
          <div style={{ color: '#94a3b8', fontSize: 16, fontWeight: 900, textTransform: 'uppercase' }}>
            Acceptance
          </div>
          <div style={{ marginTop: 12, display: 'grid', gap: 7, color: '#e2e8f0', fontSize: 15, fontWeight: 700 }}>
            {acceptanceCriteria.slice(0, 4).map((item) => (
              <div key={item}>- {item}</div>
            ))}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
