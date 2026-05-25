import React, { useState, useEffect } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Language, t } from '../i18n';
import { FredObservation, MacroCalendarEvent, MacroTab, MacroAiAnalysis, EnergyDataPoint } from '../types';
import { NuxPageHeader, NuxNotice, RiskDisclaimer, NuxButton } from './NuxPage';
import MacroDashboard from './MacroDashboard';
import MacroCalendar from './MacroCalendar';
import MacroAiPanel from './MacroAiPanel';
import { createChatSession } from '../services/geminiService';

interface MacroViewProps {
    language: Language;
    selectedTicker?: string;
}

const FRED_SERIES = ['DFF', 'CPIAUCSL', 'UNRATE', 'T10Y2Y', 'VIXCLS'];

function parseFredValue(val: string): number | null {
    if (!val || val === '.' || val === '-') return null;
    const n = parseFloat(val);
    return Number.isFinite(n) ? n : null;
}

function buildLocalFallbackAnalysis(
    fredData: Record<string, FredObservation[]>,
    energyData: EnergyDataPoint[],
    ticker?: string,
    lang: 'zh' | 'en' = 'en',
): MacroAiAnalysis {
    const dff = fredData['DFF'] || [];
    const cpi = fredData['CPIAUCSL'] || [];
    const unrate = fredData['UNRATE'] || [];
    const t10y2y = fredData['T10Y2Y'] || [];
    const vix = fredData['VIXCLS'] || [];

    const latestDff = dff.length > 0 ? parseFredValue(dff[0].value) : null;
    const latestCpi = cpi.length > 0 ? parseFredValue(cpi[0].value) : null;
    const prevCpi = cpi.length > 1 ? parseFredValue(cpi[1].value) : null;
    const latestUnrate = unrate.length > 0 ? parseFredValue(unrate[0].value) : null;
    const latestSpread = t10y2y.length > 0 ? parseFredValue(t10y2y[0].value) : null;
    const latestWti = energyData.length > 0 ? energyData[energyData.length - 1].value : null;
    const latestVix = vix.length > 0 ? parseFredValue(vix[0].value) : null;

    const cpiChange = latestCpi !== null && prevCpi !== null && prevCpi !== 0
        ? ((latestCpi - prevCpi) / Math.abs(prevCpi) * 100).toFixed(2)
        : 'N/A';
    const inverted = latestSpread !== null && latestSpread < 0;

    if (lang === 'zh') {
        return {
            overallOutlook: inverted ? '收缩性' : '混合信号',
            summary: `联邦基金利率当前为 ${latestDff?.toFixed(2) ?? 'N/A'}%。CPI 同比变化 ${cpiChange === 'N/A' ? '数据不可用' : `${cpiChange}%`}。失业率 ${latestUnrate?.toFixed(1) ?? 'N/A'}%。${inverted ? '收益率曲线倒挂——历史上与经济放缓相关，需警惕衰退风险。' : '收益率利差为正，期限结构正常。'}WTI 原油价格 $${latestWti?.toFixed(2) ?? 'N/A'}/桶。VIX 波动率指数 ${latestVix?.toFixed(2) ?? 'N/A'}，反映当前市场恐慌程度。`,
            interestRateView: `联邦基金利率: ${latestDff?.toFixed(2) ?? 'N/A'}%。${latestDff !== null && latestDff > 4.5 ? '利率仍处历史高位区间，持续收紧金融条件，可能对风险资产估值形成压力。' : latestDff !== null ? '利率处于中性区间，政策立场相对平衡。' : '数据不可用'}`,
            inflationView: `CPI 指数: ${latestCpi?.toFixed(2) ?? 'N/A'}。环比变化: ${cpiChange}%。${cpiChange !== 'N/A' && parseFloat(cpiChange) > 3 ? '通胀仍高于美联储 2% 目标，货币政策或维持紧缩倾向。' : cpiChange !== 'N/A' ? '通胀趋于目标水平，支持美联储转向宽松。' : ''}`,
            employmentView: `失业率: ${latestUnrate?.toFixed(1) ?? 'N/A'}%。${latestUnrate !== null && latestUnrate < 4 ? '劳动力市场紧张，接近充分就业水平。' : latestUnrate !== null ? '劳动力市场有所松动，但仍具韧性。' : '数据不可用'}`,
            yieldCurveSignal: `10年期-2年期利差: ${latestSpread?.toFixed(2) ?? 'N/A'}%。${inverted ? '收益率曲线倒挂——这是经济学家广泛关注的经济衰退先行指标。当前环境下，长端利率低于短端，反映市场对长期经济增长持谨慎预期。' : '利差为正，收益率曲线陡峭化，通常被视为经济信心恢复的信号。'}`,
            volatilitySignal: `VIX 波动率指数: ${latestVix?.toFixed(2) ?? 'N/A'}。${latestVix !== null && latestVix > 20 ? '市场恐慌情绪处于较高水平，投资者对短期波动性有担忧，期权隐含波动率偏高。' : latestVix !== null ? '市场情绪相对平稳，波动率处于历史正常区间。' : '数据不可用'}`,
            energyImpact: `WTI 原油价格: $${latestWti?.toFixed(2) ?? 'N/A'}/桶。能源价格直接影响通胀预期（特别是交通运输和制造业成本），也是地缘政治风险的晴雨表。${latestWti !== null && latestWti > 80 ? '高油价环境下，通胀黏性风险上升，中游利润空间扩大。' : latestWti !== null ? '低油价环境有助于降低企业运营成本和消费者支出压力。' : ''}`,
            tickerContext: ticker
                ? `对于 ${ticker}，需关注以下宏观关联：利率上升对科技股和高负债企业的估值压力；能源价格对航空、物流、制造业成本的影响；通胀环境对消费可选品的需求抑制；VIX 升高通常伴随市场风险偏好下降。`
                : '',
            risks: [
                inverted ? '收益率曲线持续倒挂，经济衰退概率上升' : '收益率曲线信号尚不明朗',
                '美联储货币政策转向时机不确定，可能超预期收紧或宽松',
                latestWti !== null && latestWti > 80 ? '高能源价格可能重新加速通胀，迫使美联储延长紧缩周期' : '能源价格波动仍是潜在的通胀扰动因素',
                '地缘政治事件（中东局势、俄乌冲突等）可能突然推高能源价格',
            ],
            keyTakeaways: [
                `联邦基金利率 ${latestDff?.toFixed(2) ?? 'N/A'}% — 密切关注 FOMC 会议纪要和官员讲话中的政策指引信号`,
                `CPI ${cpiChange}% — 通胀走势决定美联储降息节奏，2% 目标仍是政策锚点`,
                `失业率 ${latestUnrate?.toFixed(1) ?? 'N/A'}% — 劳动力市场是美联储双重使命的重要参考`,
                inverted ? '10Y2Y 利差倒挂需高度警惕 — 历史数据显示每次倒挂后 6-18 个月经济增速放缓' : '收益率曲线利差走阔反映市场对长期经济增长信心改善',
                `VIX 指数 ${latestVix?.toFixed(2) ?? 'N/A'} — 波动率高企期权对冲成本上升，长 theta 策略更具吸引力`,
            ],
            confidence: 55,
        };
    }

    return {
        overallOutlook: inverted ? 'Contractionary' : 'Mixed',
        summary: `Federal Funds Rate at ${latestDff?.toFixed(2) ?? 'N/A'}%. CPI ${cpiChange === 'N/A' ? 'data unavailable' : `${cpiChange}% change`}. Unemployment at ${latestUnrate?.toFixed(1) ?? 'N/A'}%. ${inverted ? 'Yield curve is inverted — historically associated with economic slowdowns, recession probability elevated.' : 'Yield curve spread is positive, term structure normalizing.'} WTI Crude at $${latestWti?.toFixed(2) ?? 'N/A'}/BBL. VIX at ${latestVix?.toFixed(2) ?? 'N/A'}, indicating ${latestVix !== null && latestVix > 20 ? 'elevated market stress and volatility expectations' : 'relatively calm market conditions'}.`,
        interestRateView: `Federal Funds Rate: ${latestDff?.toFixed(2) ?? 'N/A'}%. ${latestDff !== null && latestDff > 4.5 ? 'Rates remain historically elevated, maintaining tight financial conditions that weigh on risk asset valuations and credit availability.' : latestDff !== null ? 'Rates at neutral territory, policy stance balanced.' : 'Data unavailable'}`,
        inflationView: `CPI Index: ${latestCpi?.toFixed(2) ?? 'N/A'}. Month-over-month change: ${cpiChange}%. ${cpiChange !== 'N/A' && parseFloat(cpiChange) > 3 ? 'Inflation remains above the Fed\'s 2% target, suggesting restrictive policy may persist.' : cpiChange !== 'N/A' ? 'Inflation trending toward target, supporting potential Fed easing.' : ''}`,
        employmentView: `Unemployment Rate: ${latestUnrate?.toFixed(1) ?? 'N/A'}%. ${latestUnrate !== null && latestUnrate < 4 ? 'Labor market remains tight, near full employment conditions.' : latestUnrate !== null ? 'Labor market showing signs of softening while maintaining resilience.' : 'Data unavailable'}`,
        yieldCurveSignal: `10Y-2Y Spread: ${latestSpread?.toFixed(2) ?? 'N/A'}%. ${inverted ? 'Yield curve inversion persists — one of the most reliable recession indicators. Historical pattern: every U.S. recession in the past 50 years was preceded by curve inversion. Monitor for steepening as potential early recovery signal.' : 'Positive spread suggests yield curve steepening, often seen as precursor to economic confidence recovery.'}`,
        volatilitySignal: `VIX Volatility Index: ${latestVix?.toFixed(2) ?? 'N/A'}. ${latestVix !== null && latestVix > 20 ? 'Elevated volatility regime — market uncertainty elevated, options premiums high, tail-risk hedging strategies may be considered.' : latestVix !== null ? 'Volatility in normal range — market sentiment stable, risk appetite healthy.' : 'Data unavailable'}`,
        energyImpact: `WTI Crude Oil: $${latestWti?.toFixed(2) ?? 'N/A'}/BBL. Energy prices directly feed into inflation expectations (transportation, manufacturing input costs) and serve as geopolitical risk barometer. ${latestWti !== null && latestWti > 80 ? 'Elevated oil prices maintain inflation stickiness risk, expand midstream profit margins, but pressure consumer spending power.' : latestWti !== null ? 'Lower energy prices ease input cost pressures for businesses and consumers alike.' : ''}`,
        tickerContext: ticker
            ? `For ${ticker}: macro sensitivity factors include — interest rate sensitivity (rising rates compress tech/high-debt multiples), energy cost exposure (oil above $80 squeezes margins for transportation/manufacturing), inflation pass-through (CPI above target reduces consumer discretionary spending), and VIX correlation (elevated VIX typically accompanies risk-off rotation away from growth stocks).`
            : '',
        risks: [
            inverted ? 'Yield curve inversion sustained — historically precedes economic contraction by 6-18 months' : 'Yield curve normalization underway but trajectory uncertain',
            'Fed policy uncertainty: path of rate cuts/hikes hinges on incoming inflation and employment data',
            latestWti !== null && latestWti > 80 ? 'Elevated energy prices risk re-igniting inflation, potentially forcing Fed extension of restrictive policy' : 'Energy price volatility remains a key macro shock risk',
            'Geopolitical flashpoints (Middle East tensions, Russia-Ukraine, Taiwan Strait) could rapidly spike energy prices',
        ],
        keyTakeaways: [
            `Fed Funds Rate at ${latestDff?.toFixed(2) ?? 'N/A'}% — monitor FOMC minutes and Fed speakers for policy trajectory signals`,
            `CPI ${cpiChange}% — inflation trajectory determines Fed easing timetable; 2% target remains policy anchor`,
            `Unemployment at ${latestUnrate?.toFixed(1) ?? 'N/A'}% — labor market health is a key Fed dual-mandate input`,
            inverted ? '10Y2Y inversion requires continued vigilance — historical accuracy as recession indicator is high, but timing varies widely (6-18 months lead time)' : 'Yield curve steepening suggests improving longer-term growth outlook',
            `VIX at ${latestVix?.toFixed(2) ?? 'N/A'} — elevated VIX regimes increase options premium costs; consider theta-harvesting strategies`,
        ],
        confidence: 55,
    };
}

const MacroView: React.FC<MacroViewProps> = ({ language, selectedTicker }) => {
    const [activeTab, setActiveTab] = useState<MacroTab>('dashboard');
    const [energyData, setEnergyData] = useState<EnergyDataPoint[]>([]);
    const [fredData, setFredData] = useState<Record<string, FredObservation[]>>({});
    const [calendarEvents, setCalendarEvents] = useState<MacroCalendarEvent[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [partialData, setPartialData] = useState(false);
    const [aiAnalysis, setAiAnalysis] = useState<MacroAiAnalysis | null>(null);
    const [aiLoading, setAiLoading] = useState(false);
    const [aiNotice, setAiNotice] = useState<string | null>(null);

    const fetchData = async () => {
        setLoading(true);
        setError(null);
        setPartialData(false);

        try {
            const results = await Promise.allSettled([
                fetch('/api/macro/energy').then(r => r.ok ? r.json() : Promise.reject(new Error('EIA failed'))),
                ...FRED_SERIES.map(s => fetch(`/api/macro/fred/${s}`).then(r => r.ok ? r.json() : Promise.reject(new Error(`FRED ${s} failed`)))),
                fetch('/api/macro/fred-calendar').then(r => r.ok ? r.json() : Promise.reject(new Error('Calendar failed'))),
            ]);

            let hasFailure = false;

            // Energy data
            let newEnergyData: EnergyDataPoint[] = [];
            if (results[0].status === 'fulfilled') {
                const eiaResult = results[0].value;
                if (eiaResult.response?.data) {
                    newEnergyData = eiaResult.response.data.reverse();
                    setEnergyData(newEnergyData);
                }
            } else {
                hasFailure = true;
            }

            // FRED series
            const newFredData: Record<string, FredObservation[]> = {};
            FRED_SERIES.forEach((seriesId, i) => {
                const result = results[i + 1];
                if (result.status === 'fulfilled' && result.value.observations) {
                    newFredData[seriesId] = result.value.observations;
                } else {
                    hasFailure = true;
                }
            });
            setFredData(newFredData);

            // Calendar
            const calResult = results[results.length - 1];
            if (calResult.status === 'fulfilled' && Array.isArray(calResult.value)) {
                setCalendarEvents(calResult.value);
            } else {
                hasFailure = true;
            }

            setPartialData(hasFailure);

            // If everything failed, show error
            if (newEnergyData.length === 0 && Object.keys(newFredData).length === 0 && hasFailure) {
                setError(t(language, 'macro.error'));
            }
        } catch (err: any) {
            setError(err.message || t(language, 'macro.error'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleAnalyze = async () => {
        setAiLoading(true);
        setAiNotice(null);

        try {
            const session = createChatSession();

            const dataLines: string[] = [];
            if (energyData.length > 0) {
                const latest = energyData[energyData.length - 1];
                dataLines.push(`WTI Crude Oil: $${latest.value.toFixed(2)}/BBL (${latest.period})`);
            }
            FRED_SERIES.forEach(sid => {
                const obs = fredData[sid];
                if (obs?.length > 0 && parseFredValue(obs[0].value) !== null) {
                    dataLines.push(`${sid}: ${obs[0].value} (${obs[0].date})`);
                }
            });

            const langLabel = language === 'zh' ? 'Chinese (简体中文)' : 'English';
            const tickerLine = selectedTicker
                ? `The user is currently researching stock ticker: ${selectedTicker}.`
                : 'No specific ticker is selected.';

            const prompt = `You are a senior macroeconomic research analyst with expertise in Fed policy, inflation dynamics, labor markets, and energy economics. The user interface is in ${langLabel}. You MUST respond in ${langLabel} — all analysis text, all risk items, all takeaways MUST be written in ${langLabel}.

Available macro data points:
${dataLines.join('\n')}

${tickerLine}

IMPORTANT RULES:
1. Respond EXCLUSIVELY in ${langLabel}. Every field value must be in ${langLabel}.
2. Do NOT provide investment advice, buy/sell ratings, or target prices.
3. Be specific and analytical — reference actual data values in your analysis.

Analyze this macro environment and respond with ONLY a valid JSON object (no markdown, no code fences):
{
  "overallOutlook": "Expansionary" | "Contractionary" | "Neutral" | "Mixed",
  "summary": "A detailed 4-5 sentence overview of the current macro environment, referencing specific data values and their implications",
  "interestRateView": "Deep analysis of Fed Funds Rate: current level, recent trajectory, FOMC signal, impact on borrowing costs and risk assets. 3-4 sentences in ${langLabel}.",
  "inflationView": "Detailed CPI analysis: current index level, month-over-month and year-over-year change rate, Fed's inflation target gap, implications for policy. 3-4 sentences in ${langLabel}.",
  "employmentView": "Comprehensive labor market assessment: unemployment rate trend, job openings, participation rate context, wage growth implications. 3-4 sentences in ${langLabel}.",
  "yieldCurveSignal": "In-depth yield curve analysis: 10Y-2Y spread current value, inversion duration, historical recession signal reliability, market implications. 3-4 sentences in ${langLabel}.",
  "volatilitySignal": "VIX analysis: current level, recent trend, typical range context, options market stress indicators. 3-4 sentences in ${langLabel}.",
  "energyImpact": "WTI crude analysis: current price, recent trend, geopolitical drivers, inflation pass-through expectations, sector impact. 3-4 sentences in ${langLabel}.",
  "tickerContext": "${selectedTicker ? `For ${selectedTicker}: sector relevance to macro variables, sensitivity to rates/energy/inflation, key macro headwinds or tailwinds. 3-4 sentences in ${langLabel}.` : ''}",
  "risks": ["Risk 1 (in ${langLabel}): specific macro risk with data reference", "Risk 2 (in ${langLabel}): another risk factor", "Risk 3 (in ${langLabel}): third risk element", "Risk 4 (in ${langLabel}): fourth risk consideration"],
  "keyTakeaways": ["Takeaway 1 (in ${langLabel}): actionable insight with data", "Takeaway 2 (in ${langLabel}): another key point", "Takeaway 3 (in ${langLabel}): third insight", "Takeaway 4 (in ${langLabel}): fourth conclusion", "Takeaway 5 (in ${langLabel}): additional finding"],
  "confidence": 80
}

Your analysis should be rich, data-driven, and insightful — not generic boilerplate. Reference the actual numbers from the data points above.`;

            const response = await session.sendMessage(prompt);
            const text = response.text || '';

            // Try to extract JSON from the response
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                const parsed = JSON.parse(jsonMatch[0]);
                setAiAnalysis({
                    overallOutlook: parsed.overallOutlook || 'Mixed',
                    summary: parsed.summary || '',
                    interestRateView: parsed.interestRateView || '',
                    inflationView: parsed.inflationView || '',
                    employmentView: parsed.employmentView || '',
                    yieldCurveSignal: parsed.yieldCurveSignal || '',
                    volatilitySignal: parsed.volatilitySignal || '',
                    energyImpact: parsed.energyImpact || '',
                    tickerContext: parsed.tickerContext || '',
                    risks: Array.isArray(parsed.risks) ? parsed.risks : [],
                    keyTakeaways: Array.isArray(parsed.keyTakeaways) ? parsed.keyTakeaways : [],
                    confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 50,
                });
            } else {
                setAiAnalysis(buildLocalFallbackAnalysis(fredData, energyData, selectedTicker, language));
            }
        } catch (e) {
            setAiNotice(t(language, 'macro.aiNoKeyFallback'));
            setAiAnalysis(buildLocalFallbackAnalysis(fredData, energyData, selectedTicker, language));
        } finally {
            setAiLoading(false);
        }
    };

    const tabs: { key: MacroTab; label: string }[] = [
        { key: 'dashboard', label: t(language, 'macro.tabs.dashboard') },
        { key: 'calendar', label: t(language, 'macro.tabs.calendar') },
        { key: 'analysis', label: t(language, 'macro.tabs.analysis') },
    ];

    return (
        <div className="h-full flex flex-col animate-fade-in space-y-6">
            <NuxPageHeader
                eyebrow={t(language, 'common.nuxEyebrow')}
                title={t(language, 'macro.title')}
                subtitle={t(language, 'macro.subtitle')}
            />

            {selectedTicker && (
                <NuxNotice tone="info">
                    {t(language, 'common.currentResearchTarget')}: {selectedTicker}
                </NuxNotice>
            )}

            <div className="flex items-center justify-between">
                <div className="flex gap-4 border-b" style={{ borderColor: 'var(--card-border-soft)' }}>
                    {tabs.map(tab => (
                        <button
                            key={tab.key}
                            onClick={() => setActiveTab(tab.key)}
                            className="pb-2 text-sm font-bold uppercase tracking-wide transition-colors border-b-2"
                            style={{
                                borderBottomColor: activeTab === tab.key ? 'var(--primary)' : 'transparent',
                                color: activeTab === tab.key ? 'var(--primary)' : 'var(--muted-foreground)',
                            }}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
                <button
                    onClick={fetchData}
                    disabled={loading}
                    className="p-2 rounded-lg border transition-colors"
                    style={{ background: 'var(--card)', borderColor: 'var(--card-border-soft)' }}
                    title={t(language, 'macro.refresh')}
                >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} style={{ color: 'var(--muted-foreground)' }} />
                </button>
            </div>

            {error ? (
                <div className="flex-1 flex items-center justify-center">
                    <div className="p-6 rounded-2xl max-w-md text-center" style={{ background: 'var(--danger-soft)', border: '1px solid var(--danger)' }}>
                        <AlertCircle className="w-12 h-12 mx-auto mb-4" style={{ color: 'var(--danger)' }} />
                        <h3 className="font-bold mb-2" style={{ color: 'var(--foreground)' }}>{t(language, 'macro.error')}</h3>
                        <p className="text-sm mb-4" style={{ color: 'var(--foreground-soft)' }}>{error}</p>
                        <NuxButton variant="primary" onClick={fetchData}>
                            {t(language, 'common.retry')}
                        </NuxButton>
                    </div>
                </div>
            ) : loading ? (
                <div className="flex-1 flex items-center justify-center">
                    <div className="flex flex-col items-center gap-4">
                        <div className="w-12 h-12 border-4 rounded-full animate-spin" style={{ borderColor: 'var(--primary-muted)', borderTopColor: 'var(--primary)' }} />
                        <p className="text-xs font-mono animate-pulse" style={{ color: 'var(--muted-foreground)' }}>
                            QUERYING MACRO DATASETS...
                        </p>
                    </div>
                </div>
            ) : (
                <>
                    {partialData && (
                        <NuxNotice tone="warning">
                            {t(language, 'macro.partialData')}
                        </NuxNotice>
                    )}
                    {activeTab === 'dashboard' && (
                        <MacroDashboard language={language} energyData={energyData} fredData={fredData} />
                    )}
                    {activeTab === 'calendar' && (
                        <MacroCalendar language={language} events={calendarEvents} />
                    )}
                    {activeTab === 'analysis' && (
                        <MacroAiPanel
                            language={language}
                            analysis={aiAnalysis}
                            loading={aiLoading}
                            notice={aiNotice}
                            onAnalyze={handleAnalyze}
                            selectedTicker={selectedTicker}
                        />
                    )}
                </>
            )}

            <RiskDisclaimer language={language} />
        </div>
    );
};

export default MacroView;
