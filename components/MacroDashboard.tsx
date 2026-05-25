import React, { useState } from 'react';
import { Activity, TrendingUp, TrendingDown, Zap, Users, GitBranch, Globe } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Language, t } from '../i18n';
import { FredObservation, EnergyDataPoint } from '../types';
import { NuxCard } from './NuxPage';

interface MacroDashboardProps {
    language: Language;
    energyData: EnergyDataPoint[];
    fredData: Record<string, FredObservation[]>;
}

const SERIES_META: Record<string, { i18nKey: string; unitKey: string; icon: React.ElementType; prefix: string }> = {
    wti: { i18nKey: 'wti', unitKey: 'wti', icon: Globe, prefix: '$' },
    DFF: { i18nKey: 'dff', unitKey: 'dff', icon: Activity, prefix: '' },
    CPIAUCSL: { i18nKey: 'cpiaucsl', unitKey: 'cpiaucsl', icon: TrendingUp, prefix: '' },
    UNRATE: { i18nKey: 'unrate', unitKey: 'unrate', icon: Users, prefix: '' },
    T10Y2Y: { i18nKey: 't10y2y', unitKey: 't10y2y', icon: GitBranch, prefix: '' },
    VIXCLS: { i18nKey: 'vixcls', unitKey: 'vixcls', icon: Zap, prefix: '' },
};

function parseFredValue(val: string): number | null {
    if (!val || val === '.' || val === '-') return null;
    const n = parseFloat(val);
    return Number.isFinite(n) ? n : null;
}

function computeFredChange(obs: FredObservation[]): { latest: number | null; previous: number | null; change: number | null; changePct: number | null } {
    const values = obs.map(o => parseFredValue(o.value)).filter((v): v is number => v !== null);
    if (values.length === 0) return { latest: null, previous: null, change: null, changePct: null };
    const latest = values[0];
    const previous = values.length > 1 ? values[1] : null;
    const change = previous !== null ? latest - previous : null;
    const changePct = previous !== null && previous !== 0 ? (change! / Math.abs(previous)) * 100 : null;
    return { latest, previous, change, changePct };
}

function computeEnergyChange(data: EnergyDataPoint[]): { latest: number | null; previous: number | null; change: number | null; changePct: number | null } {
    if (data.length === 0) return { latest: null, previous: null, change: null, changePct: null };
    const latest = data[data.length - 1].value;
    const previous = data.length > 1 ? data[data.length - 2].value : null;
    const change = previous !== null ? latest - previous : null;
    const changePct = previous !== null && previous !== 0 ? (change! / Math.abs(previous)) * 100 : null;
    return { latest, previous, change, changePct };
}

const MacroDashboard: React.FC<MacroDashboardProps> = ({ language, energyData, fredData }) => {
    const [selectedSeries, setSelectedSeries] = useState<string>('wti');
    const isUp = (change: number | null) => change !== null && change >= 0;

    const indicatorCards: { key: string; meta: typeof SERIES_META[string]; change: ReturnType<typeof computeFredChange> | ReturnType<typeof computeEnergyChange> }[] = [
        { key: 'wti', meta: SERIES_META.wti, change: computeEnergyChange(energyData) },
        ...Object.entries(SERIES_META).filter(([k]) => k !== 'wti').map(([key, meta]) => ({
            key,
            meta,
            change: computeFredChange(fredData[key] || []),
        })),
    ];

    const chartData = (() => {
        if (selectedSeries === 'wti') {
            return energyData.map(d => ({ date: d.period, value: d.value }));
        }
        const obs = fredData[selectedSeries] || [];
        return [...obs].reverse().map(o => ({ date: o.date, value: parseFredValue(o.value) })).filter(d => d.value !== null);
    })();

    const selectedMeta = SERIES_META[selectedSeries];

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {indicatorCards.map(({ key, meta, change }) => {
                    const Icon = meta.icon;
                    const up = isUp(change.change);
                    return (
                        <button
                            key={key}
                            onClick={() => setSelectedSeries(key)}
                            className={`text-left rounded-[20px] border p-4 transition-all ${
                                selectedSeries === key ? 'ring-1' : ''
                            }`}
                            style={{
                                background: 'var(--card)',
                                borderColor: selectedSeries === key ? 'var(--primary)' : 'var(--card-border-soft)',
                                ...(selectedSeries === key ? { ringColor: 'var(--primary)' } : {}),
                            }}
                        >
                            <div className="flex justify-between items-start mb-3">
                                <div className="p-1.5 rounded-lg" style={{ background: 'var(--primary-muted)' }}>
                                    <Icon className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                                </div>
                                {change.change !== null && (
                                    <div className="flex items-center gap-1 text-xs font-bold" style={{ color: up ? 'var(--success)' : 'var(--danger)' }}>
                                        {up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                                        {Math.abs(change.changePct || 0).toFixed(2)}%
                                    </div>
                                )}
                            </div>
                            <p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--muted-foreground)' }}>
                                {t(language, `macro.indicators.${meta.i18nKey}`)}
                            </p>
                            <div className="flex items-baseline gap-1">
                                <span className="text-xl font-bold" style={{ color: 'var(--foreground)' }}>
                                    {meta.prefix}{change.latest !== null ? change.latest.toFixed(2) : 'N/A'}
                                </span>
                                <span className="text-[10px]" style={{ color: 'var(--muted-foreground)' }}>
                                    {t(language, `macro.unit.${meta.unitKey}`)}
                                </span>
                            </div>
                        </button>
                    );
                })}
            </div>

            <NuxCard className="p-6 flex flex-col min-h-[350px]">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-sm font-bold" style={{ color: 'var(--foreground)' }}>
                        {t(language, 'macro.chart.historicalTrend')} — {t(language, `macro.indicators.${selectedMeta.i18nKey}`)}
                    </h3>
                    <div className="flex items-center gap-1.5 text-[10px]" style={{ color: 'var(--muted-foreground)' }}>
                        <div className="w-2 h-2 rounded-full" style={{ background: 'var(--chart-blue)' }} />
                        {t(language, `macro.indicators.${selectedMeta.i18nKey}`)}
                    </div>
                </div>
                {chartData.length > 0 ? (
                    <div className="flex-1 w-full" style={{ minHeight: 280 }}>
                        <ResponsiveContainer width="100%" height={280}>
                            <AreaChart data={chartData}>
                                <defs>
                                    <linearGradient id="macroGradient" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="var(--chart-blue)" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="var(--chart-blue)" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border-soft)" vertical={false} />
                                <XAxis
                                    dataKey="date"
                                    stroke="var(--muted-foreground)"
                                    fontSize={10}
                                    tickLine={false}
                                    axisLine={false}
                                    tickFormatter={(val) => {
                                        const parts = String(val).split('-');
                                        return parts.length >= 2 ? `${parts[1]}/${parts[0].slice(2)}` : val;
                                    }}
                                />
                                <YAxis
                                    stroke="var(--muted-foreground)"
                                    fontSize={10}
                                    tickLine={false}
                                    axisLine={false}
                                    domain={['auto', 'auto']}
                                    tickFormatter={(val) => selectedMeta.prefix ? `${selectedMeta.prefix}${val}` : `${val}`}
                                />
                                <Tooltip
                                    contentStyle={{
                                        background: 'var(--card)',
                                        border: '1px solid var(--card-border-soft)',
                                        borderRadius: '12px',
                                        fontSize: '11px',
                                    }}
                                    itemStyle={{ color: 'var(--chart-blue)' }}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="value"
                                    stroke="var(--chart-blue)"
                                    strokeWidth={2}
                                    fillOpacity={1}
                                    fill="url(#macroGradient)"
                                    animationDuration={1000}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                ) : (
                    <div className="flex-1 flex items-center justify-center">
                        <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>{t(language, 'macro.chart.noData')}</p>
                    </div>
                )}
            </NuxCard>
        </div>
    );
};

export default MacroDashboard;
