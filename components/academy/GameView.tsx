import React from 'react';
import OptionsRunnerGame from '../OptionsRunnerGame';
import { Language } from '../../i18n';
import type { AcademyInteractionEventInput } from '../../services/academyTypes';

const GameView: React.FC<{
  language: Language;
  onInteractionEvent?: (event: AcademyInteractionEventInput) => void;
}> = ({ language, onInteractionEvent }) => (
  <OptionsRunnerGame language={language} onInteractionEvent={onInteractionEvent} />
);

export default GameView;
