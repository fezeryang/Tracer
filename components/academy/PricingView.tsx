import React, { useEffect, useState } from 'react';
import { Database } from 'lucide-react';
import { Language, t } from '../../i18n';
import OptionPricingDonut from '../OptionPricingDonut';
import type { AcademyInteractionEventInput } from '../../services/academyTypes';

interface PricingViewProps {
  language: Language;
  onShowChainModal: (show: boolean) => void;
  initialStock?: number;
  initialStrike?: number;
  initialDte?: number;
  initialVol?: number;
  initialType?: 'call' | 'put';
  onParamsChange?: (params: {
    stock: number;
    strike: number;
    dte: number;
    vol: number;
    type: 'call' | 'put';
  }) => void;
  onInteractionEvent?: (event: AcademyInteractionEventInput) => void;
}

const PricingView: React.FC<PricingViewProps> = ({
  language,
  onShowChainModal,
  initialStock = 100,
  initialStrike = 100,
  initialDte = 30,
  initialVol = 0.35,
  initialType = 'call',
  onParamsChange,
  onInteractionEvent,
}) => {
  const [pricingStock, setPricingStock] = useState(initialStock);
  const [pricingStrike, setPricingStrike] = useState(initialStrike);
  const [pricingDte, setPricingDte] = useState(initialDte);
  const [pricingVol, setPricingVol] = useState(initialVol);
  const [pricingType, setPricingType] = useState<'call' | 'put'>(initialType);

  useEffect(() => {
    setPricingStock(initialStock);
    setPricingStrike(initialStrike);
    setPricingDte(initialDte);
    setPricingVol(initialVol);
    setPricingType(initialType);
  }, [initialDte, initialStock, initialStrike, initialType, initialVol]);

  useEffect(() => {
    onParamsChange?.({
      stock: pricingStock,
      strike: pricingStrike,
      dte: pricingDte,
      vol: pricingVol,
      type: pricingType,
    });
  }, [onParamsChange, pricingDte, pricingStock, pricingStrike, pricingType, pricingVol]);

  const emitPricingChange = (field: string, value: number | string) => {
    onInteractionEvent?.({
      type: 'slider_changed',
      source: 'pricing',
      summary: `Changed pricing ${field}`,
      metadata: { field, value },
    });
  };

  return (
    <div className="animate-fade-in flex flex-col gap-6">
      <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-4 backdrop-blur-md flex flex-wrap items-end gap-4">
        <div className="flex-1 min-w-[120px]">
          <label className="text-[10px] uppercase font-bold text-slate-500 mb-1 block">
            {t(language, 'academy.pricingStockPrice')}
          </label>
          <input
            type="number"
            value={pricingStock}
            onChange={(e) => {
              const value = Number(e.target.value);
              setPricingStock(value);
              emitPricingChange('stock', value);
            }}
            className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:border-indigo-500/50 outline-none font-mono"
          />
        </div>
        <div className="flex-1 min-w-[120px]">
          <label className="text-[10px] uppercase font-bold text-slate-500 mb-1 block">
            {t(language, 'academy.pricingStrikePrice')}
          </label>
          <input
            type="number"
            value={pricingStrike}
            onChange={(e) => {
              const value = Number(e.target.value);
              setPricingStrike(value);
              emitPricingChange('strike', value);
            }}
            className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:border-indigo-500/50 outline-none font-mono"
          />
        </div>
        <div className="flex-1 min-w-[120px]">
          <label className="text-[10px] uppercase font-bold text-slate-500 mb-1 block">
            {t(language, 'academy.pricingVolatility')}
          </label>
          <input
            type="range"
            min="0.1"
            max="2.0"
            step="0.05"
            value={pricingVol}
            onChange={(e) => {
              const value = Number(e.target.value);
              setPricingVol(value);
              emitPricingChange('volatility', value);
            }}
            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-fuchsia-500"
          />
          <div className="text-right text-[10px] text-fuchsia-400 mt-1 font-mono">{(pricingVol * 100).toFixed(0)}%</div>
        </div>
        <div className="flex-1 min-w-[120px]">
          <label className="text-[10px] uppercase font-bold text-slate-500 mb-1 block">
            {t(language, 'academy.pricingTimeDays')}
          </label>
          <input
            type="range"
            min="1"
            max="365"
            step="1"
            value={pricingDte}
            onChange={(e) => {
              const value = Number(e.target.value);
              setPricingDte(value);
              emitPricingChange('dte', value);
            }}
            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
          />
          <div className="text-right text-[10px] text-amber-400 mt-1 font-mono">{pricingDte} {t(language, 'academy.labDTE')}</div>
        </div>
        <div>
          <div className="flex bg-slate-950 p-1 rounded-lg border border-white/10">
            <button
              onClick={() => {
                setPricingType('call');
                emitPricingChange('type', 'call');
              }}
              className={`px-4 py-2 rounded-md text-xs font-bold uppercase transition-colors ${pricingType === 'call' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-white'}`}
            >
              {t(language, 'academy.pricingCall')}
            </button>
            <button
              onClick={() => {
                setPricingType('put');
                emitPricingChange('type', 'put');
              }}
              className={`px-4 py-2 rounded-md text-xs font-bold uppercase transition-colors ${pricingType === 'put' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-white'}`}
            >
              {t(language, 'academy.pricingPut')}
            </button>
          </div>
        </div>
        <button
          onClick={() => {
            onShowChainModal(true);
            onInteractionEvent?.({
              type: 'contract_loaded',
              source: 'pricing',
              summary: 'Requested real options chain data',
              metadata: { dataMode: 'real' },
            });
          }}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-bold transition-all border border-white/5 flex items-center gap-2"
        >
          <Database className="w-4 h-4" /> {t(language, 'academy.pricingLoadRealData')}
        </button>
      </div>

      <div className="h-[500px]">
        <OptionPricingDonut
          stockPrice={pricingStock}
          strikePrice={pricingStrike}
          dte={pricingDte}
          volatility={pricingVol}
          riskFreeRate={0.05}
          optionType={pricingType}
        />
      </div>
    </div>
  );
};

export default PricingView;
