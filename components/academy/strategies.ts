import { Language, t } from '../../i18n';

export type StrategyType = 'bullish' | 'bearish' | 'neutral' | 'volatile';

export interface StrategyDetail {
  id: string;
  nameKey: string;
  type: StrategyType;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  risk: 'Low' | 'Medium' | 'High' | 'Unlimited';
  setupKey: string;
  descriptionKey: string;
  idealIV: 'Low' | 'High' | 'Any';
  greeks: {
    delta: string;
    theta: string;
    vega: string;
  };
  scenarioKey: string;
  riskDetailKey: string;
}

export const STRATEGIES: StrategyDetail[] = [
  {
    id: 'long-call',
    nameKey: 'academy.strategyLongCall',
    type: 'bullish',
    difficulty: 'Beginner',
    risk: 'Medium',
    setupKey: 'academy.setupLongCall',
    descriptionKey: 'academy.descLongCall',
    idealIV: 'Low',
    greeks: { delta: '+', theta: '-', vega: '+' },
    scenarioKey: 'academy.scenarioLongCall',
    riskDetailKey: 'academy.riskLongCall',
  },
  {
    id: 'covered-call',
    nameKey: 'academy.strategyCoveredCall',
    type: 'bullish',
    difficulty: 'Beginner',
    risk: 'Low',
    setupKey: 'academy.setupCoveredCall',
    descriptionKey: 'academy.descCoveredCall',
    idealIV: 'High',
    greeks: { delta: '+', theta: '+', vega: '-' },
    scenarioKey: 'academy.scenarioCoveredCall',
    riskDetailKey: 'academy.riskCoveredCall',
  },
  {
    id: 'bull-call-spread',
    nameKey: 'academy.strategyBullCallSpread',
    type: 'bullish',
    difficulty: 'Intermediate',
    risk: 'Low',
    setupKey: 'academy.setupBullCallSpread',
    descriptionKey: 'academy.descBullCallSpread',
    idealIV: 'Low',
    greeks: { delta: '+', theta: '~', vega: '~' },
    scenarioKey: 'academy.scenarioBullCallSpread',
    riskDetailKey: 'academy.riskBullCallSpread',
  },
  {
    id: 'long-put',
    nameKey: 'academy.strategyLongPut',
    type: 'bearish',
    difficulty: 'Beginner',
    risk: 'Medium',
    setupKey: 'academy.setupLongPut',
    descriptionKey: 'academy.descLongPut',
    idealIV: 'Low',
    greeks: { delta: '-', theta: '-', vega: '+' },
    scenarioKey: 'academy.scenarioLongPut',
    riskDetailKey: 'academy.riskLongPut',
  },
  {
    id: 'bear-put-spread',
    nameKey: 'academy.strategyBearPutSpread',
    type: 'bearish',
    difficulty: 'Intermediate',
    risk: 'Low',
    setupKey: 'academy.setupBearPutSpread',
    descriptionKey: 'academy.descBearPutSpread',
    idealIV: 'Low',
    greeks: { delta: '-', theta: '~', vega: '~' },
    scenarioKey: 'academy.scenarioBearPutSpread',
    riskDetailKey: 'academy.riskBearPutSpread',
  },
  {
    id: 'iron-condor',
    nameKey: 'academy.strategyIronCondor',
    type: 'neutral',
    difficulty: 'Advanced',
    risk: 'Medium',
    setupKey: 'academy.setupIronCondor',
    descriptionKey: 'academy.descIronCondor',
    idealIV: 'High',
    greeks: { delta: '~', theta: '+', vega: '-' },
    scenarioKey: 'academy.scenarioIronCondor',
    riskDetailKey: 'academy.riskIronCondor',
  },
  {
    id: 'iron-butterfly',
    nameKey: 'academy.strategyIronButterfly',
    type: 'neutral',
    difficulty: 'Advanced',
    risk: 'High',
    setupKey: 'academy.setupIronButterfly',
    descriptionKey: 'academy.descIronButterfly',
    idealIV: 'High',
    greeks: { delta: '~', theta: '++', vega: '--' },
    scenarioKey: 'academy.scenarioIronButterfly',
    riskDetailKey: 'academy.riskIronButterfly',
  },
  {
    id: 'straddle',
    nameKey: 'academy.strategyStraddle',
    type: 'volatile',
    difficulty: 'Intermediate',
    risk: 'High',
    setupKey: 'academy.setupStraddle',
    descriptionKey: 'academy.descStraddle',
    idealIV: 'Low',
    greeks: { delta: '~', theta: '--', vega: '++' },
    scenarioKey: 'academy.scenarioStraddle',
    riskDetailKey: 'academy.riskStraddle',
  },
];

export const formatGreekDisplay = (value: string, language: Language): string => {
  if (value === '++') return t(language, 'academy.greekDoublePositive');
  if (value === '--') return t(language, 'academy.greekDoubleNegative');
  if (value === '+') return '+ ' + t(language, 'academy.greekPositive');
  if (value === '-') return '- ' + t(language, 'academy.greekNegative');
  return '~ ' + t(language, 'academy.greekNeutral');
};

export const greekSignClass = (value: string): string => {
  if (value === '+' || value === '++') return 'text-emerald-400';
  if (value === '-' || value === '--') return 'text-rose-400';
  return 'text-slate-300';
};
