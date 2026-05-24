import React, { useEffect, useState } from 'react';
import { Settings, Database, Box } from 'lucide-react';
import { Language, t } from '../../i18n';
import VolatilitySurface from '../VolatilitySurface';
import { OptionContract } from '../../types';
import type { AcademyInteractionEventInput } from '../../services/academyTypes';

interface SurfaceViewProps {
  language: Language;
  showChainModal: boolean;
  onShowChainModal: (show: boolean) => void;
  selectedContractInfo: { ticker: string; expiry: string } | null;
  onContractSelect: (ticker: string, expiration: string, contract: OptionContract, currentPrice: number) => void;
  initialStrike?: number;
  initialVol?: number;
  initialType?: 'call' | 'put';
  initialRate?: number;
  onParamsChange?: (params: {
    strike: number;
    vol: number;
    type: 'call' | 'put';
    rate: number;
  }) => void;
  onInteractionEvent?: (event: AcademyInteractionEventInput) => void;
}

const SurfaceView: React.FC<SurfaceViewProps> = ({
  language,
  showChainModal,
  onShowChainModal,
  selectedContractInfo,
  onContractSelect,
  initialStrike = 100,
  initialVol = 0.4,
  initialType = 'call',
  initialRate = 0.05,
  onParamsChange,
  onInteractionEvent,
}) => {
  const [surfaceVol, setSurfaceVol] = useState(initialVol);
  const [surfaceRate, setSurfaceRate] = useState(initialRate);
  const [surfaceType, setSurfaceType] = useState<'call' | 'put'>(initialType);
  const [surfaceStrike, setSurfaceStrike] = useState(initialStrike);

  useEffect(() => {
    setSurfaceStrike(initialStrike);
    setSurfaceVol(initialVol);
    setSurfaceType(initialType);
    setSurfaceRate(initialRate);
  }, [initialRate, initialStrike, initialType, initialVol]);

  useEffect(() => {
    onParamsChange?.({
      strike: surfaceStrike,
      vol: surfaceVol,
      type: surfaceType,
      rate: surfaceRate,
    });
  }, [onParamsChange, surfaceRate, surfaceStrike, surfaceType, surfaceVol]);

  const emitSurfaceChange = (field: string, value: number | string) => {
    onInteractionEvent?.({
      type: field === 'contract' ? 'contract_loaded' : 'slider_changed',
      source: 'surface',
      summary: `Changed surface ${field}`,
      metadata: { field, value },
    });
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-[600px] animate-fade-in">
      <div className="flex-1 bg-slate-900/40 border border-white/10 rounded-2xl p-1 backdrop-blur-md shadow-2xl relative">
        <VolatilitySurface volatility={surfaceVol} riskFreeRate={surfaceRate} isCall={surfaceType === 'call'} strikePrice={surfaceStrike} />
      </div>

      <div className="w-full lg:w-80 flex flex-col gap-4">
        <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 backdrop-blur-md">
          <div className="flex justify-between items-center mb-4">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
              <Settings className="w-4 h-4" /> {t(language, 'academy.surfaceParameters')}
            </h4>
            {selectedContractInfo && (
              <span className="text-[9px] bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 rounded border border-indigo-500/30">
                {selectedContractInfo.ticker}
              </span>
            )}
          </div>

          <button
            onClick={() => {
              onShowChainModal(true);
              emitSurfaceChange('contract', selectedContractInfo?.ticker || 'requested');
            }}
            className="w-full py-3 mb-6 rounded-xl border border-white/10 bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-white transition-all flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wide"
          >
            <Database className="w-4 h-4" /> {t(language, 'academy.surfaceSelectContract')}
          </button>

          <div className="space-y-6">
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-2">{t(language, 'academy.surfaceStrikePrice')}</label>
              <input
                type="number"
                value={surfaceStrike}
                onChange={(e) => {
                  const value = parseFloat(e.target.value);
                  setSurfaceStrike(value);
                  emitSurfaceChange('strike', value);
                }}
                className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-sm text-white font-mono focus:border-indigo-500/50 outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-2">{t(language, 'academy.surfaceOptionType')}</label>
              <div className="flex bg-slate-950 p-1 rounded-lg border border-white/10">
                <button
                  onClick={() => {
                    setSurfaceType('call');
                    emitSurfaceChange('type', 'call');
                  }}
                  className={`flex-1 py-1.5 rounded-md text-xs font-bold uppercase transition-colors ${surfaceType === 'call' ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 hover:text-white'}`}
                >
                  {t(language, 'academy.pricingCall')}
                </button>
                <button
                  onClick={() => {
                    setSurfaceType('put');
                    emitSurfaceChange('type', 'put');
                  }}
                  className={`flex-1 py-1.5 rounded-md text-xs font-bold uppercase transition-colors ${surfaceType === 'put' ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 hover:text-white'}`}
                >
                  {t(language, 'academy.pricingPut')}
                </button>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-slate-400">{t(language, 'academy.surfaceImpliedVol')}</span>
                <span className="text-cyan-400 font-mono">{(surfaceVol * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="1.5"
                step="0.05"
                value={surfaceVol}
                onChange={(e) => {
                  const value = parseFloat(e.target.value);
                  setSurfaceVol(value);
                  emitSurfaceChange('volatility', value);
                }}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-slate-400">{t(language, 'academy.surfaceRiskFreeRate')}</span>
                <span className="text-amber-400 font-mono">{(surfaceRate * 100).toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min="0.0"
                max="0.15"
                step="0.005"
                value={surfaceRate}
                onChange={(e) => {
                  const value = parseFloat(e.target.value);
                  setSurfaceRate(value);
                  emitSurfaceChange('rate', value);
                }}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
              />
            </div>
          </div>
        </div>

        <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl p-5 flex-grow">
          <h4 className="text-indigo-300 font-bold text-sm mb-2 flex items-center gap-2">
            <Box className="w-4 h-4" /> {t(language, 'academy.surfaceUnderstandingMesh')}
          </h4>
          <ul className="text-xs text-slate-300 space-y-3 list-disc pl-4">
            <li>
              <strong>{t(language, 'academy.surfaceMeshDepth')}:</strong> {t(language, 'academy.surfaceMeshDepthDesc')}
            </li>
            <li>
              <strong>{t(language, 'academy.surfaceMeshWidth')}:</strong> {t(language, 'academy.surfaceMeshWidthDesc')}
            </li>
            <li>
              <strong>{t(language, 'academy.surfaceMeshColor')}:</strong> {t(language, 'academy.surfaceMeshColorDesc')}
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default SurfaceView;
