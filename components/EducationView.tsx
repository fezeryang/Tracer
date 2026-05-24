import React, { useState } from 'react';
import { Language, t } from '../i18n';
import { NuxPageHeader, RiskDisclaimer } from './NuxPage';
import { OptionContract } from '../types';
import OptionsChainView from './OptionsChainView';
import AcademyWorkspace from './academy/AcademyWorkspace';

const EducationView: React.FC<{ language: Language }> = ({ language }) => {
  const [showChainModal, setShowChainModal] = useState(false);
  const [selectedContractInfo, setSelectedContractInfo] = useState<{ ticker: string; expiry: string } | null>(null);

  // Pricing state shared between PricingView and chain modal
  const [pricingParams, setPricingParams] = useState({
    stock: 100, strike: 100, dte: 30, vol: 0.35, type: 'call' as 'call' | 'put',
  });
  const [surfaceParams, setSurfaceParams] = useState({
    strike: 100, vol: 0.4, type: 'call' as 'call' | 'put', rate: 0.05,
  });

  const handleContractSelect = (ticker: string, expiration: string, contract: OptionContract, currentPrice: number) => {
    const dte = Math.max(1, Math.ceil((new Date(expiration).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));

    setPricingParams({
      stock: currentPrice,
      strike: contract.strike,
      vol: contract.impliedVolatility / 100,
      type: contract.type,
      dte,
    });
    setSurfaceParams({
      strike: contract.strike,
      vol: contract.impliedVolatility / 100,
      type: contract.type,
      rate: surfaceParams.rate,
    });
    setSelectedContractInfo({ ticker, expiry: expiration });
    setShowChainModal(false);
  };

  return (
    <div className="mt-6 animate-fade-in pb-20 relative">
      <NuxPageHeader
        eyebrow={t(language, 'common.nuxEyebrow')}
        title={t(language, 'academy.title')}
        subtitle={t(language, 'academy.subtitle')}
      />

      {showChainModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-8 animate-fade-in">
          <div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-5xl h-full max-h-[800px] overflow-hidden flex flex-col shadow-2xl">
            <div className="p-4 border-b border-white/10 flex justify-between items-center">
              <h3 className="text-white font-bold">{t(language, 'backtest.selectContract')}</h3>
              <button onClick={() => setShowChainModal(false)} className="text-slate-400 hover:text-white">
                {t(language, 'common.close')}
              </button>
            </div>
            <div className="flex-grow overflow-hidden p-4">
              <OptionsChainView language={language} initialTicker="SPY" onSelectContract={handleContractSelect} />
            </div>
          </div>
        </div>
      )}

      <AcademyWorkspace
        language={language}
        onShowChainModal={setShowChainModal}
        selectedContractInfo={selectedContractInfo}
        onContractSelect={handleContractSelect}
        pricingParams={pricingParams}
        surfaceParams={surfaceParams}
        onPricingParamsChange={setPricingParams}
        onSurfaceParamsChange={setSurfaceParams}
      />

      <RiskDisclaimer language={language} />
    </div>
  );
};

export default EducationView;
