import React, { useState } from 'react';
import { TrendingUp, TrendingDown, MinusCircle, Target, ShieldCheck, Microscope, Zap, Activity, BookOpen, GraduationCap } from 'lucide-react';
import { Language, t } from '../../i18n';
import StrategySimulator from '../StrategySimulator';
import { STRATEGIES, StrategyType, formatGreekDisplay, greekSignClass } from './strategies';
import { StrategyRecommendation } from '../../types';
import type { AcademyInteractionEventInput } from '../../services/academyTypes';

const getExampleChartData = (id: string): StrategyRecommendation => {
  const basePrice = 100;
  let legs: any[] = [];

  switch (id) {
    case 'long-call':
      legs = [{ type: 'call', action: 'buy', strike: 105, premium: 2.5, expiration: '30d' }];
      break;
    case 'covered-call':
      legs = [{ type: 'put', action: 'sell', strike: 100, premium: 3.0, expiration: '30d' }];
      break;
    case 'bull-call-spread':
      legs = [
        { type: 'call', action: 'buy', strike: 100, premium: 4.0, expiration: '30d' },
        { type: 'call', action: 'sell', strike: 110, premium: 1.5, expiration: '30d' },
      ];
      break;
    case 'long-put':
      legs = [{ type: 'put', action: 'buy', strike: 95, premium: 2.5, expiration: '30d' }];
      break;
    case 'bear-put-spread':
      legs = [
        { type: 'put', action: 'buy', strike: 100, premium: 4.0, expiration: '30d' },
        { type: 'put', action: 'sell', strike: 90, premium: 1.5, expiration: '30d' },
      ];
      break;
    case 'iron-condor':
      legs = [
        { type: 'call', action: 'sell', strike: 110, premium: 1.5, expiration: '30d' },
        { type: 'call', action: 'buy', strike: 115, premium: 0.5, expiration: '30d' },
        { type: 'put', action: 'sell', strike: 90, premium: 1.5, expiration: '30d' },
        { type: 'put', action: 'buy', strike: 85, premium: 0.5, expiration: '30d' },
      ];
      break;
    case 'iron-butterfly':
      legs = [
        { type: 'call', action: 'sell', strike: 100, premium: 3.5, expiration: '30d' },
        { type: 'call', action: 'buy', strike: 110, premium: 0.8, expiration: '30d' },
        { type: 'put', action: 'sell', strike: 100, premium: 3.5, expiration: '30d' },
        { type: 'put', action: 'buy', strike: 90, premium: 0.8, expiration: '30d' },
      ];
      break;
    case 'straddle':
      legs = [
        { type: 'call', action: 'buy', strike: 100, premium: 3.5, expiration: '30d' },
        { type: 'put', action: 'buy', strike: 100, premium: 3.5, expiration: '30d' },
      ];
      break;
    default:
      legs = [];
  }

  return {
    name: 'Example',
    ticker: 'EXAMPLE',
    currentPrice: basePrice,
    thesis: 'Neutral',
    explanation: '',
    legs,
    maxProfit: 0,
    maxLoss: 0,
    breakEven: [],
    pop: 50,
    riskScore: 5,
    complexity: 'Medium',
  };
};

const difficultyKey = (d: string): string => {
  if (d === 'Beginner') return 'academy.difficultyBeginner';
  if (d === 'Intermediate') return 'academy.difficultyIntermediate';
  return 'academy.difficultyAdvanced';
};

const PlaybookView: React.FC<{
  language: Language;
  onInteractionEvent?: (event: AcademyInteractionEventInput) => void;
}> = ({ language, onInteractionEvent }) => {
  const [filter, setFilter] = useState<'all' | StrategyType>('all');

  const filteredStrategies =
    filter === 'all'
      ? STRATEGIES
      : STRATEGIES.filter((s) => s.type === filter || (filter === 'neutral' && s.type === 'volatile'));

  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wide">
          {t(language, 'academy.browseStrategies')}
        </h4>
        <div className="flex bg-slate-900/50 p-1 rounded-lg border border-white/5 scale-90 origin-right">
          {(['all', 'bullish', 'bearish', 'neutral'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-md text-xs font-medium capitalize transition-all ${
                filter === f
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {t(language, f === 'all' ? 'academy.filterAll' : f === 'bullish' ? 'academy.filterBullish' : f === 'bearish' ? 'academy.filterBearish' : 'academy.filterNeutral')}
            </button>
          ))}
        </div>
      </div>

      {/* Greeks Concept Cards */}
      {filter === 'all' && (
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <GraduationCap className="w-4 h-4 text-indigo-400" />
            <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wide">{t(language, 'academy.GreeksConcepts')}</h4>
          </div>
          <div className="mb-8 grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-4">
            {(['Delta', 'Theta', 'Vega'] as const).map((greek) => {
              const themeMap = { Delta: 'emerald' as const, Theta: 'amber' as const, Vega: 'cyan' as const };
              const theme = themeMap[greek];
              const themeClasses = {
                emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:border-emerald-500/50',
                amber: 'bg-amber-500/10 text-amber-400 border-amber-500/20 hover:border-amber-500/50',
                cyan: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20 hover:border-cyan-500/50',
              };
              const tipClasses = {
                emerald: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300',
                amber: 'bg-amber-500/10 border-amber-500/20 text-amber-300',
                cyan: 'bg-cyan-500/10 border-cyan-500/20 text-cyan-300',
              };
              const icons = { Delta: TrendingUp, Theta: Activity, Vega: Zap };
              const Icon = icons[greek];
              return (
                <div key={greek} className={`p-5 rounded-2xl border bg-slate-900/40 backdrop-blur-md transition-all duration-300 group ${themeClasses[theme].split(' ').slice(2).join(' ')}`}>
                  <div className="flex items-center gap-3 mb-3">
                    <div className={`p-2.5 rounded-xl ${themeClasses[theme].split(' ').slice(0, 2).join(' ')}`}>
                      <Icon size={20} />
                    </div>
                    <h3 className="text-lg font-bold text-white">{t(language, `academy.concept${greek}Title`)}</h3>
                  </div>
                  <p className="text-slate-400 text-sm leading-relaxed mb-4">{t(language, `academy.concept${greek}Desc`)}</p>
                  <div className={`p-3 rounded-lg border flex gap-3 items-start ${tipClasses[theme]}`}>
                    <Zap className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider mb-0.5 opacity-80">{t(language, 'academy.tradersEdge')}</p>
                      <p className="text-xs leading-snug">{t(language, `academy.concept${greek}Tip`)}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Learning Path */}
      {filter === 'all' && (
        <div className="mb-6 bg-indigo-500/5 border border-indigo-500/10 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <BookOpen className="w-4 h-4 text-indigo-400" />
            <span className="text-sm font-bold text-indigo-300">{t(language, 'academy.learningPath')}</span>
          </div>
          <p className="text-xs text-slate-400 mb-3">{t(language, 'academy.learningPathDesc')}</p>
          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 rounded-full text-xs font-bold border border-emerald-500/20">
              {t(language, 'academy.levelBasic')}: {t(language, 'academy.learningPathBasicStrategies')}
            </span>
            <span className="text-slate-600">→</span>
            <span className="px-3 py-1 bg-amber-500/10 text-amber-400 rounded-full text-xs font-bold border border-amber-500/20">
              {t(language, 'academy.levelIntermediate')}: {t(language, 'academy.learningPathIntermediateStrategies')}
            </span>
            <span className="text-slate-600">→</span>
            <span className="px-3 py-1 bg-rose-500/10 text-rose-400 rounded-full text-xs font-bold border border-rose-500/20">
              {t(language, 'academy.levelAdvanced')}: {t(language, 'academy.learningPathAdvancedStrategies')}
            </span>
          </div>
        </div>
      )}

      <div className="grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr))] gap-6">
        {filteredStrategies.map((strat) => (
          <div
            key={strat.id}
            className="group bg-slate-900/30 border border-white/5 hover:border-indigo-500/30 rounded-2xl p-6 transition-all hover:bg-slate-900/50 flex flex-col h-full"
          >
            {/* Header */}
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center gap-3">
                <span
                  className={`p-2 rounded-lg ${
                    strat.type === 'bullish'
                      ? 'bg-emerald-500/10 text-emerald-400'
                      : strat.type === 'bearish'
                        ? 'bg-rose-500/10 text-rose-400'
                        : 'bg-violet-500/10 text-violet-400'
                  }`}
                >
                  {strat.type === 'bullish' && <TrendingUp className="w-5 h-5" />}
                  {strat.type === 'bearish' && <TrendingDown className="w-5 h-5" />}
                  {(strat.type === 'neutral' || strat.type === 'volatile') && <MinusCircle className="w-5 h-5" />}
                </span>
                <div>
                  <h4 className="font-bold text-white text-lg leading-tight">{t(language, strat.nameKey)}</h4>
                  <span
                    className={`text-[10px] uppercase font-bold tracking-wider ${
                      strat.difficulty === 'Beginner'
                        ? 'text-emerald-400'
                        : strat.difficulty === 'Intermediate'
                          ? 'text-amber-400'
                          : 'text-rose-400'
                    }`}
                  >
                    {t(language, difficultyKey(strat.difficulty))}
                  </span>
                </div>
              </div>
              <div className="text-xs font-mono text-slate-500 bg-black/20 px-2 py-1 rounded border border-white/5">
                {t(language, strat.setupKey)}
              </div>
            </div>

            {/* P/L Chart */}
            <div className="mb-6 w-full h-[320px] bg-slate-950/30 rounded-lg border border-white/5 relative overflow-hidden">
              <StrategySimulator
                initialStrategy={getExampleChartData(strat.id)}
                language={language}
                dataModeLabel={t(language, 'academy.dataMode.simulation')}
                onInteractionEvent={onInteractionEvent}
              />
            </div>

            <p className="text-slate-300 text-sm leading-relaxed mb-6 flex-grow">
              {t(language, strat.descriptionKey)}
            </p>

            {/* Greeks Engine */}
            <div className="mb-5 bg-slate-950/40 rounded-xl p-3 border border-white/5">
              <div className="flex items-center gap-2 mb-2">
                <Microscope className="w-3 h-3 text-indigo-400" />
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                  {t(language, 'academy.greeksEngine')}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['delta', 'theta', 'vega'] as const).map((greek) => (
                  <div key={greek} className="bg-slate-900/50 rounded-lg p-2 text-center border border-white/5">
                    <div className="text-[9px] text-slate-500 uppercase mb-1">
                      {t(language, `academy.greek${greek.charAt(0).toUpperCase() + greek.slice(1)}`)}
                    </div>
                    <div className={`text-[10px] font-bold ${greekSignClass(strat.greeks[greek])}`}>
                      {formatGreekDisplay(strat.greeks[greek], language)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Scenario & Risks */}
            <div className="space-y-3 text-xs bg-indigo-500/5 rounded-xl p-4 border border-indigo-500/10">
              <div>
                <span className="text-indigo-300 font-bold block mb-1 flex items-center gap-1.5">
                  <Target className="w-3 h-3" /> {t(language, 'academy.winningScenario')}
                </span>
                <p className="text-slate-400 leading-snug">"{t(language, strat.scenarioKey)}"</p>
              </div>
              <div className="pt-2 border-t border-white/5">
                <span className="text-rose-400 font-bold block mb-1 flex items-center gap-1.5">
                  <ShieldCheck className="w-3 h-3" /> {t(language, 'academy.mainRisk')}
                </span>
                <p className="text-slate-400 leading-snug">{t(language, strat.riskDetailKey)}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
};

export default PlaybookView;
