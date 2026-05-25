import React from 'react';
import { Sparkles, AlertTriangle, ChevronRight } from 'lucide-react';
import { Language, t } from '../i18n';
import { MacroAiAnalysis } from '../types';
import { NuxCard, NuxButton, NuxNotice } from './NuxPage';

interface MacroAiPanelProps {
    language: Language;
    analysis: MacroAiAnalysis | null;
    loading: boolean;
    notice: string | null;
    onAnalyze: () => void;
    selectedTicker?: string;
}

const outlookColors: Record<string, { background: string; color: string }> = {
    Expansionary: { background: 'var(--success-soft)', color: 'var(--success)' },
    Contractionary: { background: 'var(--danger-soft)', color: 'var(--danger)' },
    Neutral: { background: 'var(--card)', color: 'var(--muted-foreground)' },
    Mixed: { background: 'var(--warning-soft)', color: 'var(--warning)' },
    扩张性: { background: 'var(--success-soft)', color: 'var(--success)' },
    收缩性: { background: 'var(--danger-soft)', color: 'var(--danger)' },
    中性: { background: 'var(--card)', color: 'var(--muted-foreground)' },
    混合信号: { background: 'var(--warning-soft)', color: 'var(--warning)' },
};

const outlookLabelKeys: Record<string, string> = {
    Expansionary: 'macro.outlookExpansionary',
    Contractionary: 'macro.outlookContractionary',
    Neutral: 'macro.outlookNeutral',
    Mixed: 'macro.outlookMixed',
    扩张性: 'macro.outlookExpansionary',
    收缩性: 'macro.outlookContractionary',
    中性: 'macro.outlookNeutral',
    混合信号: 'macro.outlookMixed',
};

const SIGNAL_SECTIONS: { key: keyof MacroAiAnalysis; labelKey: string }[] = [
    { key: 'interestRateView', labelKey: 'macro.interestRateView' },
    { key: 'inflationView', labelKey: 'macro.inflationView' },
    { key: 'employmentView', labelKey: 'macro.employmentView' },
    { key: 'yieldCurveSignal', labelKey: 'macro.yieldCurveSignal' },
    { key: 'volatilitySignal', labelKey: 'macro.volatilitySignal' },
    { key: 'energyImpact', labelKey: 'macro.energyImpact' },
];

const MacroAiPanel: React.FC<MacroAiPanelProps> = ({ language, analysis, loading, notice, onAnalyze, selectedTicker }) => {
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4" style={{ color: 'var(--ai-purple)' }} />
                    <span className="text-sm font-bold" style={{ color: 'var(--foreground)' }}>
                        {t(language, 'macro.tabs.analysis')}
                    </span>
                </div>
                <NuxButton variant="primary" onClick={onAnalyze} disabled={loading}>
                    {loading ? t(language, 'macro.analyzing') : t(language, 'macro.analyzeButton')}
                </NuxButton>
            </div>

            {loading && (
                <div className="flex items-center justify-center py-12">
                    <div className="flex flex-col items-center gap-3">
                        <div className="w-10 h-10 border-4 rounded-full animate-spin" style={{ borderColor: 'var(--primary-muted)', borderTopColor: 'var(--primary)' }} />
                        <p className="text-xs font-mono animate-pulse" style={{ color: 'var(--muted-foreground)' }}>
                            {t(language, 'macro.analyzing')}
                        </p>
                    </div>
                </div>
            )}

            {notice && (
                <NuxNotice tone="warning">
                    <AlertTriangle className="w-4 h-4 inline mr-2" />
                    {notice}
                </NuxNotice>
            )}

            {!analysis && !loading && (
                <NuxNotice tone="info">
                    <strong>{t(language, 'macro.aiEmptyTitle')}</strong>
                    <br />
                    {t(language, 'macro.aiEmptyBody')}
                </NuxNotice>
            )}

            {analysis && !loading && (
                <div className="space-y-4">
                    <NuxCard className="p-5">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-sm font-bold" style={{ color: 'var(--foreground)' }}>
                                {t(language, 'macro.overallOutlook')}
                            </h3>
                            <span
                                className="text-xs font-bold px-3 py-1 rounded-full"
                                style={outlookColors[analysis.overallOutlook] || outlookColors.Neutral}
                            >
                                {t(language, outlookLabelKeys[analysis.overallOutlook] || 'macro.outlookNeutral')}
                            </span>
                        </div>
                        <p className="text-sm leading-relaxed" style={{ color: 'var(--foreground-soft)' }}>
                            {analysis.summary}
                        </p>
                        <div className="mt-3 flex items-center gap-2">
                            <span className="text-[10px] font-bold uppercase" style={{ color: 'var(--muted-foreground)' }}>
                                {t(language, 'macro.confidence')}
                            </span>
                            <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--card)' }}>
                                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${analysis.confidence}%`, background: 'var(--primary)' }} />
                            </div>
                            <span className="text-[10px] font-bold" style={{ color: 'var(--primary)' }}>{analysis.confidence}%</span>
                        </div>
                    </NuxCard>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {SIGNAL_SECTIONS.map(({ key, labelKey }) => {
                            const text = analysis[key];
                            if (!text || typeof text !== 'string') return null;
                            return (
                                <NuxCard key={key} className="p-4">
                                    <h4 className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--primary)' }}>
                                        {t(language, labelKey)}
                                    </h4>
                                    <p className="text-xs leading-relaxed" style={{ color: 'var(--foreground-soft)' }}>
                                        {text}
                                    </p>
                                </NuxCard>
                            );
                        })}
                    </div>

                    {selectedTicker && analysis.tickerContext && (
                        <NuxCard className="p-4">
                            <h4 className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--gold)' }}>
                                {t(language, 'macro.tickerContext')} — {selectedTicker}
                            </h4>
                            <p className="text-xs leading-relaxed" style={{ color: 'var(--foreground-soft)' }}>
                                {analysis.tickerContext}
                            </p>
                        </NuxCard>
                    )}

                    {analysis.risks && analysis.risks.length > 0 && (
                        <NuxCard className="p-4">
                            <h4 className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--danger)' }}>
                                {t(language, 'macro.risks')}
                            </h4>
                            <ul className="space-y-1">
                                {analysis.risks.map((risk, i) => (
                                    <li key={i} className="flex items-start gap-2 text-xs" style={{ color: 'var(--foreground-soft)' }}>
                                        <ChevronRight className="w-3 h-3 mt-0.5 flex-shrink-0" style={{ color: 'var(--danger)' }} />
                                        {risk}
                                    </li>
                                ))}
                            </ul>
                        </NuxCard>
                    )}

                    {analysis.keyTakeaways && analysis.keyTakeaways.length > 0 && (
                        <NuxCard className="p-4">
                            <h4 className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--success)' }}>
                                {t(language, 'macro.keyTakeaways')}
                            </h4>
                            <ol className="space-y-1 list-decimal list-inside">
                                {analysis.keyTakeaways.map((item, i) => (
                                    <li key={i} className="text-xs leading-relaxed" style={{ color: 'var(--foreground-soft)' }}>
                                        {item}
                                    </li>
                                ))}
                            </ol>
                        </NuxCard>
                    )}
                </div>
            )}
        </div>
    );
};

export default MacroAiPanel;