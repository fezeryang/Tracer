import React from 'react';
import StrategyBuilder, { type StrategyBuilderSnapshot } from '../StrategyBuilder';
import { Language } from '../../i18n';
import type { AcademyInteractionEventInput, AcademySnapshot } from '../../services/academyTypes';

interface LabViewProps {
  language?: Language;
  onSnapshotChange?: (snapshot: AcademySnapshot['lab']) => void;
  onInteractionEvent?: (event: AcademyInteractionEventInput) => void;
}

const LabView: React.FC<LabViewProps> = ({ language = 'en', onSnapshotChange, onInteractionEvent }) => (
  <StrategyBuilder
    language={language}
    onInteractionEvent={onInteractionEvent}
    onSnapshotChange={(snapshot: StrategyBuilderSnapshot) => {
      onSnapshotChange?.({
        stockPrice: snapshot.stockPrice,
        dte: snapshot.dte,
        iv: snapshot.iv,
        legCount: snapshot.legCount,
        netGreeks: {
          delta: snapshot.netGreeks.delta,
          gamma: snapshot.netGreeks.gamma,
          theta: snapshot.netGreeks.theta,
          vega: snapshot.netGreeks.vega,
          rho: snapshot.netGreeks.rho,
        },
      });
    }}
  />
);

export default LabView;
