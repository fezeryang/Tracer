
import React, { useEffect, useMemo, useState } from 'react';
import { Newspaper, Radio, Target, History, Zap, RefreshCw, Activity, Info, ChevronDown, ChevronUp } from 'lucide-react';
import { fetchStockNews, fetchStockQuote } from '../services/marketDataService';
import { aggregateNewsSentiment, analyzeSentiment } from '../services/sentimentAnalysisService';
import { analyzeNewsImpact } from '../services/newsImpactClient';
import { NewsImpactAnalysis, NewsItem, NewsSentimentAggregate } from '../types';
import { Language, t } from '../i18n';
import { NuxPageHeader, NuxNotice, RiskDisclaimer } from './NuxPage';

interface NewsImpactViewProps {
    language: Language;
    selectedTicker?: string;
    lastImpactResult?: {
        analysis: NewsImpactAnalysis;
        aggregate: NewsSentimentAggregate;
        ticker: string;
        timestamp: number;
    } | null;
    onImpactResult?: (result: {
        analysis: NewsImpactAnalysis;
        aggregate: NewsSentimentAggregate;
        ticker: string;
        timestamp: number;
    } | null) => void;
}

const normalizeTicker = (value: string | undefined) => (value || 'NVDA').trim().toUpperCase();
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const deterministicIndex = (ticker: string, length: number) => (
    ticker.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0) % Math.max(length, 1)
);

const buildFallbackNews = (ticker: string, price: number): NewsItem => {
    const simHeadlines = [
        { title: `BREAKING: ${ticker} announces strategic partnership to accelerate AI roadmap.`, sentiment: 'Positive' },
        { title: `Reports suggest ${ticker} is facing supply chain headwinds in Q3.`, sentiment: 'Negative' },
        { title: `${ticker} reveals new product line exceeding performance expectations.`, sentiment: 'Positive' },
        { title: `Regulatory concerns mount for ${ticker} over market dominance.`, sentiment: 'Negative' },
        { title: `Analysts upgrade ${ticker} after stronger operating update near $${(price * 1.15).toFixed(0)} reference level.`, sentiment: 'Positive' },
    ];
    const sim = simHeadlines[deterministicIndex(ticker, simHeadlines.length)];
    const sentiment = analyzeSentiment(sim.title);

    return {
        title: sim.title,
        image: '',
        site: 'MarketWire (Simulated)',
        text: 'This is a simulated news item because live news could not be fetched from the API.',
        url: '#',
        publishedDate: new Date().toISOString(),
        sentiment: sentiment.sentiment,
        sentimentScore: sentiment.score,
    };
};

const positionForMove = (move: number, rangeMin: number, rangeMax: number) => (
    clamp(((move - rangeMin) / Math.max(rangeMax - rangeMin, 1)) * 100, 0, 100)
);

const FIVE_MINUTES = 5 * 60 * 1000;

const NewsImpactView: React.FC<NewsImpactViewProps> = ({ language, selectedTicker, lastImpactResult, onImpactResult }) => {
    const [ticker, setTicker] = useState(() => normalizeTicker(selectedTicker));
    const [tickerEdited, setTickerEdited] = useState(false);
    const [loading, setLoading] = useState(false);
    const [analysis, setAnalysis] = useState<NewsImpactAnalysis | null>(null);
    const [sentimentAggregate, setSentimentAggregate] = useState<NewsSentimentAggregate | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [introExpanded, setIntroExpanded] = useState(true);
    const [expandedEvent, setExpandedEvent] = useState<number | null>(null);

    // Restore from background result on mount
    useEffect(() => {
        if (analysis || !lastImpactResult) return;
        const age = Date.now() - lastImpactResult.timestamp;
        if (age < FIVE_MINUTES) {
            setAnalysis(lastImpactResult.analysis);
            setSentimentAggregate(lastImpactResult.aggregate);
            setIntroExpanded(false);
            setNotice(t(language, 'impact.resultRestored'));
        }
    }, [lastImpactResult, analysis, language]);

    useEffect(() => {
        const normalized = normalizeTicker(selectedTicker);
        if (tickerEdited || normalized === ticker) return;
        setTicker(normalized);
    }, [selectedTicker, ticker, tickerEdited]);

    const analyze = async () => {
        if (!ticker) return;
        setLoading(true);
        setNotice(null);
        try {
            const [quote, news] = await Promise.all([
                fetchStockQuote(ticker),
                fetchStockNews(ticker, { forceRefresh: true })
            ]);

            const analyzedNews = news && news.length > 0 ? news : [buildFallbackNews(ticker, quote.price)];
            const aggregate = aggregateNewsSentiment(analyzedNews);
            const targetNews = aggregate.topHeadlines[0]
                ? analyzedNews.find((item) => item.title === aggregate.topHeadlines[0].title) || analyzedNews[0]
                : analyzedNews[0];
            setSentimentAggregate(aggregate);

            const currentMove = quote.changePercent;

            const response = await analyzeNewsImpact({
                ticker,
                headline: targetNews.title,
                publishedTime: targetNews.publishedDate,
                currentMove,
                sentimentPreScore: analyzeSentiment(`${targetNews.title} ${targetNews.text}`),
                aggregate,
            });

            if (response.analysis) {
                setAnalysis(response.analysis);
                setIntroExpanded(false);
                onImpactResult?.({
                    analysis: response.analysis,
                    aggregate,
                    ticker,
                    timestamp: Date.now(),
                });
                if (response.modelRoute?.provider === 'local') setNotice(t(language, 'impact.noKeyFallback'));
            } else {
                setNotice(t(language, 'impact.error'));
            }

        } catch {
            setNotice(t(language, 'impact.error'));
        } finally {
            setLoading(false);
        }
    };

    const gauge = useMemo(() => {
        if (!analysis) return null;
        const low = Math.min(analysis.predictedMoveLow, analysis.predictedMoveHigh, analysis.currentMove, 0);
        const high = Math.max(analysis.predictedMoveLow, analysis.predictedMoveHigh, analysis.currentMove, 0);
        const padding = Math.max(2, (high - low) * 0.2);
        const rangeMin = low - padding;
        const rangeMax = high + padding;
        const predictedLeft = positionForMove(analysis.predictedMoveLow, rangeMin, rangeMax);
        const predictedRight = positionForMove(analysis.predictedMoveHigh, rangeMin, rangeMax);
        const current = positionForMove(analysis.currentMove, rangeMin, rangeMax);
        const predictedMid = (predictedLeft + predictedRight) / 2;
        return {
            predictedLeft,
            predictedWidth: Math.max(4, predictedRight - predictedLeft),
            current,
            predictedMid,
            alphaLeft: Math.min(current, predictedMid),
            alphaWidth: Math.max(6, Math.abs(predictedMid - current)),
        };
    }, [analysis]);

    const confidenceLevel = useMemo(() => {
        if (!analysis) return null;
        const c = analysis.confidence;
        if (c < 40) return { label: t(language, 'impact.confidenceLow'), color: 'bg-rose-500', textColor: 'text-rose-400' };
        if (c <= 70) return { label: t(language, 'impact.confidenceMedium'), color: 'bg-amber-500', textColor: 'text-amber-400' };
        return { label: t(language, 'impact.confidenceHigh'), color: 'bg-emerald-500', textColor: 'text-emerald-400' };
    }, [analysis, language]);

    const verdictTooltip = useMemo(() => {
        if (!analysis) return '';
        return t(language, `impact.aiVerdict.${analysis.verdict.toLowerCase().replace(/\s+/g, '_')}`);
    }, [analysis, language]);

    return (
        <div className="animate-fade-in w-full pb-10">
            <NuxPageHeader eyebrow={t(language, 'common.nuxEyebrow')} title={t(language, 'impact.title')} subtitle={t(language, 'impact.subtitle')} />
            {notice && (
                <NuxNotice tone={notice === t(language, 'impact.resultRestored') ? 'success' : 'warning'}>
                    {notice}
                </NuxNotice>
            )}

            {/* Header */}
            <div className="mb-8 bg-slate-900/60 p-6 rounded-2xl border border-white/10 backdrop-blur-md flex flex-col md:flex-row justify-between items-center gap-6">
                <div>
                    <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                        <Radio className="w-6 h-6 text-rose-500 animate-pulse" />
                        {t(language, 'impact.title')}
                        {loading && (
                            <span className="ml-2 text-xs bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-normal">
                                {t(language, 'impact.backgroundBadge')}
                            </span>
                        )}
                    </h2>
                    <p className="text-slate-400 text-sm mt-1">{t(language, 'impact.subtitle')}</p>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <input
                        type="text"
                        value={ticker}
                        onChange={(e) => {
                            setTickerEdited(true);
                            setTicker(e.target.value.toUpperCase());
                        }}
                        className="w-full bg-slate-950 border border-white/10 rounded-xl pl-4 py-3 text-white font-mono focus:border-indigo-500/50 outline-none uppercase font-bold"
                        placeholder={t(language, 'impact.tickerPlaceholder')}
                    />
                    <button
                        onClick={analyze}
                        disabled={loading}
                        className="px-6 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-rose-500/20 disabled:opacity-50 flex items-center gap-2"
                    >
                        {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                        {t(language, 'impact.predict')}
                    </button>
                </div>
            </div>

            {/* Phase 2: Feature Introduction Card */}
            {introExpanded && !analysis && (
                <div className="mb-8 bg-slate-900/60 border border-white/10 rounded-2xl p-6 backdrop-blur-md">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            <Info className="w-5 h-5 text-indigo-400" />
                            {t(language, 'impact.introTitle')}
                        </h3>
                        <button
                            onClick={() => setIntroExpanded(false)}
                            className="text-slate-400 hover:text-white transition-colors"
                            aria-label="Collapse intro"
                        >
                            <ChevronUp className="w-5 h-5" />
                        </button>
                    </div>

                    {/* 3-Step Flow */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                        <div className="flex items-start gap-3 p-4 rounded-xl bg-slate-950/50 border border-white/5">
                            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
                                <Newspaper className="w-5 h-5 text-indigo-400" />
                            </div>
                            <div>
                                <div className="text-white font-semibold text-sm">{t(language, 'impact.introStep1')}</div>
                                <div className="text-slate-500 text-xs mt-1">{t(language, 'impact.introStep1Desc')}</div>
                            </div>
                        </div>
                        <div className="flex items-start gap-3 p-4 rounded-xl bg-slate-950/50 border border-white/5">
                            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center">
                                <Activity className="w-5 h-5 text-emerald-400" />
                            </div>
                            <div>
                                <div className="text-white font-semibold text-sm">{t(language, 'impact.introStep2')}</div>
                                <div className="text-slate-500 text-xs mt-1">{t(language, 'impact.introStep2Desc')}</div>
                            </div>
                        </div>
                        <div className="flex items-start gap-3 p-4 rounded-xl bg-slate-950/50 border border-white/5">
                            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-rose-500/20 border border-rose-500/30 flex items-center justify-center">
                                <Target className="w-5 h-5 text-rose-400" />
                            </div>
                            <div>
                                <div className="text-white font-semibold text-sm">{t(language, 'impact.introStep3')}</div>
                                <div className="text-slate-500 text-xs mt-1">{t(language, 'impact.introStep3Desc')}</div>
                            </div>
                        </div>
                    </div>

                    {/* Metric Explanations */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="text-xs text-slate-400 bg-slate-950/30 rounded-lg p-3 border border-white/5">
                            <span className="text-indigo-300 font-semibold">{t(language, 'impact.priceImpactVelocity')}</span>
                            <p className="mt-1 text-slate-500">{t(language, 'impact.introMetricGauge')}</p>
                        </div>
                        <div className="text-xs text-slate-400 bg-slate-950/30 rounded-lg p-3 border border-white/5">
                            <span className="text-emerald-300 font-semibold">{t(language, 'impact.sentimentVelocity')}</span>
                            <p className="mt-1 text-slate-500">{t(language, 'impact.introMetricVelocity')}</p>
                        </div>
                        <div className="text-xs text-slate-400 bg-slate-950/30 rounded-lg p-3 border border-white/5">
                            <span className="text-amber-300 font-semibold">{t(language, 'impact.historicalPatterns')}</span>
                            <p className="mt-1 text-slate-500">{t(language, 'impact.introMetricHistory')}</p>
                        </div>
                        <div className="text-xs text-slate-400 bg-slate-950/30 rounded-lg p-3 border border-white/5">
                            <span className="text-rose-300 font-semibold">{t(language, 'impact.confidence')}</span>
                            <p className="mt-1 text-slate-500">{t(language, 'impact.introMetricConfidence')}</p>
                        </div>
                    </div>
                </div>
            )}

            {!introExpanded && !analysis && (
                <button
                    onClick={() => setIntroExpanded(true)}
                    className="mb-4 text-xs text-slate-500 hover:text-slate-300 flex items-center gap-1 transition-colors"
                >
                    <ChevronDown className="w-3 h-3" />
                    {t(language, 'impact.introCollapsed')}
                </button>
            )}

            {analysis && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                    {/* Hero: Headline & Verdict */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-slate-900/60 border-l-4 border-rose-500 rounded-r-2xl p-6 backdrop-blur-md relative overflow-hidden">
                             <div className="absolute top-0 right-0 p-4 opacity-10">
                                 <Newspaper className="w-32 h-32" />
                             </div>
                             <div className="relative z-10">
                                 <div className="flex items-center gap-2 mb-2">
                                     <span className="bg-rose-500 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider animate-pulse">{t(language, 'impact.breaking')}</span>
                                     <span className="text-slate-400 text-xs font-mono">{new Date(analysis.publishedTime).toLocaleTimeString()}</span>
                                 </div>
                                 <h3 className="text-xl md:text-2xl font-bold text-white leading-tight mb-4">
                                     "{analysis.headline}"
                                 </h3>
                                 <div className="flex items-center gap-4 flex-wrap">
                                     <div className="group relative">
                                         <div className={`px-4 py-2 rounded-lg border font-bold uppercase tracking-wide text-sm cursor-help ${
                                             analysis.verdict === 'Positive Event Signal' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50' :
                                             analysis.verdict === 'Negative Event Signal' ? 'bg-rose-500/20 text-rose-400 border-rose-500/50' :
                                             analysis.verdict === 'Likely Priced In' ? 'bg-slate-500/20 text-slate-300 border-slate-500/50' :
                                             'bg-amber-500/20 text-amber-400 border-amber-500/50'
                                         }`}>
                                             {t(language, 'impact.verdict')}: {t(language, `chat.impact.${analysis.verdict.toLowerCase().replace(/\s+/g, '_')}`)}
                                         </div>
                                         {verdictTooltip && (
                                             <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 rounded-lg bg-slate-800 border border-white/10 text-xs text-slate-200 w-64 text-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                                                 {verdictTooltip}
                                             </div>
                                         )}
                                     </div>
                                     {/* Phase 5: Confidence bar */}
                                     <div className="flex items-center gap-2">
                                         <div className="text-slate-400 text-sm flex items-center gap-1">
                                             <Target className="w-4 h-4 text-indigo-400" /> {t(language, 'impact.confidence')}:
                                         </div>
                                         <div className="flex items-center gap-2">
                                             <div className="w-20 h-2 bg-slate-800 rounded-full overflow-hidden">
                                                 <div className={`h-full rounded-full ${confidenceLevel?.color || 'bg-slate-500'}`} style={{ width: `${analysis.confidence}%` }} />
                                             </div>
                                             <span className={`font-bold text-sm ${confidenceLevel?.textColor || 'text-white'}`}>{analysis.confidence}%</span>
                                             <span className={`text-[10px] font-semibold uppercase ${confidenceLevel?.textColor || 'text-slate-400'}`}>{confidenceLevel?.label}</span>
                                         </div>
                                         <div className="group relative">
                                             <Info className="w-3.5 h-3.5 text-slate-500 cursor-help" />
                                             <div className="absolute bottom-full right-0 mb-2 px-3 py-2 rounded-lg bg-slate-800 border border-white/10 text-xs text-slate-300 w-56 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                                                 {t(language, 'impact.confidenceExplanation')}
                                             </div>
                                         </div>
                                     </div>
                                 </div>
                             </div>
                        </div>

                        {/* Phase 3: AI Verdict Enhancement */}
                        <div className="bg-slate-900/60 border border-indigo-500/20 rounded-2xl p-6 backdrop-blur-md">
                            <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                                <Info className="w-4 h-4" />
                                {t(language, 'impact.aiVerdict')}
                            </h4>
                            <p className="text-sm text-slate-300 leading-relaxed">
                                {analysis.reasoning}
                            </p>
                        </div>

                        {/* The Impact Gauge */}
                        <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 backdrop-blur-md">
                            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-6 flex items-center gap-2">
                                <Activity className="w-4 h-4 text-indigo-400" /> {t(language, 'impact.priceImpactVelocity')}
                            </h4>

                            <div className="relative pt-8 pb-24">
                                {/* Track */}
                                <div className="h-4 bg-slate-800 rounded-full w-full relative">
                                    {/* Predicted Range Zone */}
                                    {gauge && (
                                        <div
                                            className="absolute h-full bg-indigo-500/20 border-x border-indigo-500/50 group relative"
                                            style={{
                                                left: `${gauge.predictedLeft}%`,
                                                width: `${gauge.predictedWidth}%`,
                                            }}
                                        >
                                            <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 px-2 py-1 rounded bg-slate-800 border border-white/10 text-[10px] text-indigo-300 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                                                {t(language, 'impact.gaugePredictedRange')}: {analysis.predictedMoveLow}% ~ {analysis.predictedMoveHigh}%
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Current Marker */}
                                <div className="group absolute top-0 flex flex-col items-center transition-all duration-1000" style={{ left: `${gauge?.current ?? 50}%` }}>
                                    <div className="text-xs font-bold text-white mb-1">{t(language, 'impact.current')}</div>
                                    <div className="w-0.5 h-12 bg-white relative">
                                        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-3 h-3 bg-white rounded-full"></div>
                                    </div>
                                    <div className={`mt-2 font-mono font-bold text-lg ${analysis.currentMove > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                        {analysis.currentMove > 0 ? '+' : ''}{analysis.currentMove}%
                                    </div>
                                    <div className="absolute -bottom-16 left-1/2 -translate-x-1/2 px-2 py-1 rounded bg-slate-800 border border-white/10 text-[10px] text-slate-300 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                                        {t(language, 'impact.gaugeCurrentMove')}
                                    </div>
                                </div>

                                {/* Predicted Marker */}
                                <div className="group absolute top-0 flex flex-col items-center transition-all duration-1000" style={{ left: `${gauge?.predictedMid ?? 50}%` }}>
                                    <div className="text-xs font-bold text-indigo-400 mb-1">{t(language, 'impact.predicted')}</div>
                                    <div className="w-0.5 h-12 bg-indigo-500/50 border-l border-dashed border-indigo-400 relative">
                                        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-3 h-3 bg-indigo-500 border border-indigo-300 rounded-full"></div>
                                    </div>
                                    <div className="mt-2 font-mono font-bold text-lg text-indigo-300">
                                        {analysis.predictedMoveLow}% - {analysis.predictedMoveHigh}%
                                    </div>
                                    <div className="absolute -bottom-16 left-1/2 -translate-x-1/2 px-2 py-1 rounded bg-slate-800 border border-white/10 text-[10px] text-indigo-300 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                                        {t(language, 'impact.gaugePredictedMove')}
                                    </div>
                                </div>

                                {/* Alpha Arrow */}
                                <div
                                    className="group absolute top-1/2 -translate-y-1/2 h-0.5 bg-emerald-500/50 flex items-center justify-center"
                                    style={{
                                        left: `${gauge?.alphaLeft ?? 45}%`,
                                        width: `${gauge?.alphaWidth ?? 10}%`,
                                    }}
                                >
                                    <div className="bg-emerald-900/80 px-2 py-0.5 rounded text-[10px] text-emerald-400 font-bold uppercase border border-emerald-500/30">
                                        {analysis.remainingAlpha > 0 ? '+' : ''}{analysis.remainingAlpha}% {t(language, 'impact.alphaLeft')}
                                    </div>
                                    <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 px-2 py-1 rounded bg-slate-800 border border-white/10 text-[10px] text-emerald-300 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                                        {t(language, 'impact.gaugeAlphaExplanation')}
                                    </div>
                                </div>

                            </div>

                            {/* Phase 4: Gauge explanation text */}
                            <p className="mt-6 text-xs text-slate-500">
                                {t(language, 'impact.gaugeExplanation')}
                            </p>
                        </div>
                    </div>

                    {/* Sidebar: Similar Events */}
                    <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 backdrop-blur-md">
                         <div className="flex items-center justify-between mb-1">
                             <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                 <History className="w-4 h-4 text-amber-400" /> {t(language, 'impact.historicalPatterns')}
                             </h4>
                             <div className="group relative">
                                 <Info className="w-3.5 h-3.5 text-slate-600 cursor-help" />
                                 <div className="absolute top-full right-0 mt-2 px-3 py-2 rounded-lg bg-slate-800 border border-white/10 text-xs text-slate-300 w-56 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                                     {t(language, 'impact.historyExplanation')}
                                 </div>
                             </div>
                         </div>
                         <div className="space-y-3">
                             {analysis.similarEvents.map((evt, idx) => (
                                 <div key={idx} className="p-3 bg-slate-950/50 rounded-xl border border-white/5 hover:border-indigo-500/30 transition-colors">
                                     <button
                                         onClick={() => setExpandedEvent(expandedEvent === idx ? null : idx)}
                                         className="w-full text-left"
                                         aria-expanded={expandedEvent === idx}
                                     >
                                         <div className="flex justify-between items-start mb-2">
                                             <span className="text-xs font-bold text-white line-clamp-1 w-2/3">{evt.event}</span>
                                             <span className="text-[10px] text-slate-500">{evt.date}</span>
                                         </div>
                                         <div className="flex items-center justify-between">
                                             <div className="flex items-center gap-1.5">
                                                 <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
                                                 <span className="text-[10px] text-indigo-300 uppercase font-bold">{evt.similarity}% {t(language, 'impact.match')}</span>
                                             </div>
                                             <div className="flex items-center gap-1.5">
                                                 <div className={`font-mono font-bold text-sm ${evt.movePercent > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                     {evt.movePercent > 0 ? '+' : ''}{evt.movePercent}%
                                                 </div>
                                                 {expandedEvent === idx ? <ChevronUp className="w-3 h-3 text-slate-500" /> : <ChevronDown className="w-3 h-3 text-slate-500" />}
                                             </div>
                                         </div>
                                     </button>
                                     {expandedEvent === idx && (
                                         <div className="mt-3 pt-3 border-t border-white/5">
                                             <p className="text-xs text-slate-400 leading-relaxed">
                                                 {evt.description || t(language, 'impact.historyNoDescription')}
                                             </p>
                                             <p className="text-[10px] text-slate-500 mt-2">
                                                 {t(language, 'impact.historySimilarity')}: {evt.similarity}%
                                             </p>
                                         </div>
                                     )}
                                 </div>
                             ))}
                             {analysis.similarEvents.length === 0 && (
                                 <div className="text-center py-8 text-slate-500 text-sm">
                                     {t(language, 'impact.noHistoricalPatterns')}
                                 </div>
                             )}
                         </div>

                         {sentimentAggregate && (
                           <div className="mt-6 pt-6 border-t border-white/5">
                             <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">{t(language, 'impact.topHeadlines')}</h4>
                             <div className="space-y-2">
                               {sentimentAggregate.topHeadlines.map((headline) => (
                                 <div key={`${headline.title}-${headline.publishedDate || ''}`} className="rounded-lg border border-white/5 bg-slate-950/40 p-2">
                                   <div className="line-clamp-2 text-xs font-semibold text-slate-200">{headline.title}</div>
                                   <div className="mt-1 flex justify-between text-[10px] uppercase text-slate-500">
                                     <span>{headline.source || t(language, 'impact.unknownSource')}</span>
                                     <span className={headline.score > 0 ? 'text-emerald-300' : headline.score < 0 ? 'text-rose-300' : 'text-slate-400'}>
                                       {headline.sentiment} · {headline.score > 0 ? '+' : ''}{headline.score}
                                     </span>
                                   </div>
                                 </div>
                               ))}
                             </div>
                           </div>
                         )}

                         {/* Phase 6: Sentiment Velocity with color-coded bars */}
                         <div className="mt-6 pt-6 border-t border-white/5">
                             <div className="flex items-center justify-between mb-3">
                                 <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t(language, 'impact.sentimentVelocity')}</h4>
                                 <div className="group relative">
                                     <Info className="w-3.5 h-3.5 text-slate-600 cursor-help" />
                                     <div className="absolute top-full right-0 mt-2 px-3 py-2 rounded-lg bg-slate-800 border border-white/10 text-xs text-slate-300 w-56 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                                         {t(language, 'impact.velocityExplanation')}
                                     </div>
                                 </div>
                             </div>
                             <div className="flex items-end gap-1 h-20 relative">
                                 {/* Neutral reference line at 50% */}
                                 <div className="absolute left-0 right-0 border-t border-dashed border-slate-600/50" style={{ bottom: '50%' }} />
                                 {(sentimentAggregate?.velocity.length ? sentimentAggregate.velocity : [50]).map((h, i) => (
                                     <div key={i} className={`flex-1 rounded-t-sm relative group transition-colors ${
                                         h > 55 ? 'bg-emerald-500/30 hover:bg-emerald-500/50' :
                                         h < 45 ? 'bg-rose-500/30 hover:bg-rose-500/50' :
                                         'bg-slate-500/20 hover:bg-slate-500/40'
                                     }`} style={{ height: `${h}%` }}>
                                         <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 px-2 py-1 rounded bg-slate-800 border border-white/10 text-[9px] text-white whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                                             {t(language, 'impact.velocityScoreLabel')}: {h} · {h > 55 ? t(language, 'impact.velocityPositive') : h < 45 ? t(language, 'impact.velocityNegative') : t(language, 'impact.velocityNeutral')}
                                         </div>
                                     </div>
                                 ))}
                             </div>
                             <div className="flex justify-between text-[9px] text-slate-500 mt-1 font-mono uppercase">
                                 <span>{t(language, 'impact.newsBreak')}</span>
                                 <span>{t(language, 'impact.now')}</span>
                             </div>
                         </div>
                    </div>

                </div>
            )}
            {!analysis && !loading && !introExpanded && (
                <NuxNotice tone="info">
                    <strong>{t(language, 'impact.emptyTitle')}</strong> {t(language, 'impact.emptyBody')}
                </NuxNotice>
            )}
            <RiskDisclaimer language={language} />
        </div>
    );
};

export default NewsImpactView;
