import { t, type Language } from '../i18n';
import type { AcademyLesson, AcademyRuntimeSnapshot } from './academyTypes';

export type AcademyLessonCompositionProps = {
  compositionId: string;
  title: string;
  concepts: string[];
  activeConcept: string;
  dataMode: 'real' | 'fallback' | 'simulation';
  tool: string;
  stock: number;
  strike: number;
  dte: number;
  volatility: number;
  optionType: 'call' | 'put';
  latestEventSummary: string;
  selectedChartPointLabel: string;
  interactionCount: number;
  acceptanceCriteria: string[];
};

const finiteOrDefault = (value: unknown, fallback: number): number => (
  Number.isFinite(Number(value)) ? Number(value) : fallback
);

const selectedChartPointLabel = (point: AcademyRuntimeSnapshot['selectedChartPoint']): string => {
  if (!point) return '';
  if (typeof point.label === 'string' && point.label.trim()) return point.label.trim().slice(0, 80);
  if (Number.isFinite(Number(point.price))) return `Spot ${Number(point.price).toFixed(2)}`;
  if (Number.isFinite(Number(point.dte))) return `DTE ${Number(point.dte)}`;
  return '';
};

export const getAcademyRemotionProps = (
  language: Language,
  lesson: AcademyLesson,
  snapshot: AcademyRuntimeSnapshot,
): AcademyLessonCompositionProps => {
  const recentEvents = snapshot.recentEvents || [];
  const latestEvent = recentEvents[recentEvents.length - 1];

  return {
    compositionId: lesson.manifest.remotionCompositionId,
    title: t(language, lesson.titleKey),
    concepts: lesson.manifest.concepts,
    activeConcept: lesson.manifest.remotionScene.focusConcept || lesson.manifest.concepts[0] || lesson.id,
    dataMode: snapshot.dataMode || 'simulation',
    tool: lesson.tool,
    stock: finiteOrDefault(snapshot.pricing?.stock ?? snapshot.lab?.stockPrice, 100),
    strike: finiteOrDefault(snapshot.pricing?.strike ?? snapshot.surface?.strike, 100),
    dte: finiteOrDefault(snapshot.pricing?.dte ?? snapshot.lab?.dte, 30),
    volatility: finiteOrDefault(snapshot.pricing?.volatility ?? snapshot.surface?.volatility ?? snapshot.lab?.iv, 0.35),
    optionType: snapshot.pricing?.type || snapshot.surface?.type || 'call',
    latestEventSummary: latestEvent?.summary || '',
    selectedChartPointLabel: selectedChartPointLabel(snapshot.selectedChartPoint),
    interactionCount: recentEvents.length,
    acceptanceCriteria: lesson.manifest.acceptanceCriteria.map((criterion) => t(language, criterion.descriptionKey)),
  };
};
