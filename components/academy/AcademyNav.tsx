import React from 'react';
import { Layers, Beaker, Gamepad2, PieChart, Box, BookOpen } from 'lucide-react';
import { Language, t } from '../../i18n';

export type AcademyTab = 'playbook' | 'lab' | '3d' | 'pricing' | 'game';

interface AcademyNavProps {
  activeView: AcademyTab;
  onViewChange: (view: AcademyTab) => void;
  language: Language;
}

const TAB_CONFIG: { key: AcademyTab; iconKey: string }[] = [
  { key: 'playbook', iconKey: 'Layers' },
  { key: 'lab', iconKey: 'Beaker' },
  { key: 'game', iconKey: 'Gamepad2' },
  { key: 'pricing', iconKey: 'PieChart' },
  { key: '3d', iconKey: 'Box' },
];

const tabLabelKey: Record<AcademyTab, string> = {
  playbook: 'academy.tabPlaybook',
  lab: 'academy.tabLab',
  game: 'academy.tabGame',
  pricing: 'academy.tabPricing',
  '3d': 'academy.tabSurface',
};

const tabIcon: Record<string, React.FC<{ className?: string }>> = {
  Layers,
  Beaker,
  Gamepad2,
  PieChart,
  Box,
};

const AcademyNav: React.FC<AcademyNavProps> = ({ activeView, onViewChange, language }) => (
  <div className="flex flex-col md:flex-row items-center justify-between mb-8 gap-4 bg-slate-900/60 p-4 rounded-2xl border border-white/5 backdrop-blur-md">
    <div className="flex items-center gap-4">
      <div className="p-2 bg-indigo-500/20 rounded-lg text-indigo-400">
        <BookOpen className="w-6 h-6" />
      </div>
      <div>
        <h3 className="text-xl font-bold text-white">{t(language, 'academy.tabPlaybook')}</h3>
        <p className="text-slate-400 text-xs mt-0.5">{t(language, 'academy.tagline')}</p>
      </div>
    </div>

    <div className="flex bg-slate-950 p-1 rounded-xl border border-white/5 overflow-x-auto scrollbar-hide max-w-full">
      {TAB_CONFIG.map(({ key, iconKey }) => {
        const Icon = tabIcon[iconKey];
        return (
          <button
            key={key}
            onClick={() => onViewChange(key)}
            className={`px-4 lg:px-6 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all whitespace-nowrap ${activeView === key ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'text-slate-400 hover:text-white'}`}
          >
            <Icon className="w-4 h-4" /> {t(language, tabLabelKey[key])}
          </button>
        );
      })}
    </div>
  </div>
);

export default AcademyNav;
