import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Circle,
  GraduationCap,
  GripVertical,
  Lightbulb,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  Sparkles,
  Target,
} from 'lucide-react';
import { Language, t } from '../../i18n';
import type {
  AcademyAgentDemoAction,
  AcademyAgentGuidance,
  AcademyInteractionEvent,
  AcademyInteractionEventInput,
  AcademyLesson,
  AcademyProgress,
  AcademyRuntimeSnapshot,
  AcademySnapshot,
  AcademyTutorFeedback,
} from '../../services/academyTypes';
import {
  ACADEMY_CURRICULUM,
  getAcademyLessonById,
  getAcademyModuleByLessonId,
  getFirstAcademyLesson,
  getNextAcademyLesson,
} from '../../services/academyCurriculumService';
import {
  createDefaultAcademyProgress,
  loadAcademyProgress,
  markAcademyLessonComplete,
  resetAcademyProgress,
  saveAcademyProgress,
} from '../../services/academyProgressService';
import { callAcademyAgent } from '../../services/academyAgentClient';
import { callAcademyTutor } from '../../services/academyTutorClient';
import {
  createAcademyInteractionEvent,
  sanitizeAcademyRuntimeSnapshot,
  trimAcademyInteractionEvents,
} from '../../services/academyRuntimeService';
import PlaybookView from './PlaybookView';
import PricingView from './PricingView';
import SurfaceView from './SurfaceView';
import LabView from './LabView';
import GameView from './GameView';
import RemotionLessonPlayer from './RemotionLessonPlayer';
import { OptionContract } from '../../types';

interface AcademyWorkspaceProps {
  language: Language;
  onShowChainModal: (show: boolean) => void;
  selectedContractInfo: { ticker: string; expiry: string } | null;
  onContractSelect: (ticker: string, expiration: string, contract: OptionContract, currentPrice: number) => void;
  pricingParams: {
    stock: number;
    strike: number;
    dte: number;
    vol: number;
    type: 'call' | 'put';
  };
  surfaceParams: {
    strike: number;
    vol: number;
    type: 'call' | 'put';
    rate: number;
  };
  onPricingParamsChange: (params: {
    stock: number;
    strike: number;
    dte: number;
    vol: number;
    type: 'call' | 'put';
  }) => void;
  onSurfaceParamsChange: (params: {
    strike: number;
    vol: number;
    type: 'call' | 'put';
    rate: number;
  }) => void;
}

const localFallbackFeedback = (language: Language): AcademyTutorFeedback => ({
  explanation: language === 'zh'
    ? 'Tutor 服务暂时不可用。你仍然可以根据课程目标自查答案，并继续使用实验工具验证概念。'
    : 'Tutor service is temporarily unavailable. You can still self-check against the lesson objective and continue with the lab.',
  hint: language === 'zh'
    ? '答案应同时包含概念、参数变化和风险边界。'
    : 'A strong answer connects the concept, parameter change, and risk boundary.',
  score: 0,
  passed: false,
  misconceptions: [],
  nextAction: language === 'zh' ? '重新提交或继续调整实验参数。' : 'Submit again or adjust the lab parameters.',
  safetyNotes: [
    language === 'zh' ? '仅供学习研究使用，不构成投资建议。' : 'For educational research only, not investment advice.',
  ],
});

const lessonToneClass = (completed: boolean, active: boolean) => {
  if (active) return 'border-indigo-400/60 bg-indigo-500/10 text-white';
  if (completed) return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100';
  return 'border-white/5 bg-slate-900/40 text-slate-300 hover:border-white/15 hover:bg-slate-900/70';
};

const getCompletionPct = (progress: AcademyProgress) => {
  const lessons = ACADEMY_CURRICULUM.modules.flatMap((module) => module.lessons);
  return Math.round((progress.completedLessonIds.length / Math.max(lessons.length, 1)) * 100);
};

const ACADEMY_LAYOUT_STORAGE_KEY = 'nux_academy_layout_v1';
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const isRecord = (value: unknown): value is Record<string, unknown> => (
  value !== null && typeof value === 'object' && !Array.isArray(value)
);

const extractChartPointFromEvent = (event: AcademyInteractionEventInput): Record<string, unknown> | undefined => {
  if (event.type !== 'chart_clicked' && event.type !== 'chart_hovered') return undefined;
  const metadata = event.metadata;
  if (!isRecord(metadata)) return undefined;
  if (isRecord(metadata.point)) return metadata.point;
  const point = {
    ...(typeof metadata.label === 'string' ? { label: metadata.label } : {}),
    ...(Number.isFinite(Number(metadata.price)) ? { price: Number(metadata.price) } : {}),
    ...(Number.isFinite(Number(metadata.profit)) ? { profit: Number(metadata.profit) } : {}),
    ...(Number.isFinite(Number(metadata.currentProfit)) ? { currentProfit: Number(metadata.currentProfit) } : {}),
    ...(typeof metadata.dataModeLabel === 'string' ? { dataModeLabel: metadata.dataModeLabel } : {}),
  };
  return Object.keys(point).length > 0 ? point : undefined;
};

const AcademyWorkspace: React.FC<AcademyWorkspaceProps> = ({
  language,
  onShowChainModal,
  selectedContractInfo,
  onContractSelect,
  pricingParams,
  surfaceParams,
  onPricingParamsChange,
  onSurfaceParamsChange,
}) => {
  const [progress, setProgress] = useState<AcademyProgress>(() => createDefaultAcademyProgress());
  const [activeLessonId, setActiveLessonId] = useState(getFirstAcademyLesson().id);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<AcademyTutorFeedback | null>(null);
  const [agentGuidance, setAgentGuidance] = useState<AcademyAgentGuidance | null>(null);
  const [isAgentThinking, setIsAgentThinking] = useState(false);
  const [agentDemoStatus, setAgentDemoStatus] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [labSnapshot, setLabSnapshot] = useState<AcademySnapshot['lab']>();
  const [selectedChartPoint, setSelectedChartPoint] = useState<Record<string, unknown> | undefined>();
  const [runtimeEvents, setRuntimeEvents] = useState<AcademyInteractionEvent[]>([]);
  const [isPathPanelOpen, setIsPathPanelOpen] = useState(true);
  const [isTutorPanelOpen, setIsTutorPanelOpen] = useState(true);
  const [pathPanelWidth, setPathPanelWidth] = useState(260);
  const [tutorPanelWidth, setTutorPanelWidth] = useState(300);
  const [resizingPanel, setResizingPanel] = useState<'path' | 'tutor' | null>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loaded = loadAcademyProgress();
    setProgress(loaded);
    setActiveLessonId(loaded.lastLessonId || getFirstAcademyLesson().id);
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(ACADEMY_LAYOUT_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (typeof parsed?.isPathPanelOpen === 'boolean') setIsPathPanelOpen(parsed.isPathPanelOpen);
      if (typeof parsed?.isTutorPanelOpen === 'boolean') setIsTutorPanelOpen(parsed.isTutorPanelOpen);
      if (Number.isFinite(Number(parsed?.pathPanelWidth))) setPathPanelWidth(clamp(Number(parsed.pathPanelWidth), 220, 340));
      if (Number.isFinite(Number(parsed?.tutorPanelWidth))) setTutorPanelWidth(clamp(Number(parsed.tutorPanelWidth), 260, 380));
    } catch {
      // Layout preferences are optional; defaults keep the workspace usable.
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(ACADEMY_LAYOUT_STORAGE_KEY, JSON.stringify({
        isPathPanelOpen,
        isTutorPanelOpen,
        pathPanelWidth,
        tutorPanelWidth,
      }));
    } catch {
      // Ignore blocked storage; this only affects preference persistence.
    }
  }, [isPathPanelOpen, isTutorPanelOpen, pathPanelWidth, tutorPanelWidth]);

  useEffect(() => {
    if (!resizingPanel) return;

    const handleMouseMove = (event: MouseEvent) => {
      const bounds = workspaceRef.current?.getBoundingClientRect();
      if (!bounds) return;
      if (resizingPanel === 'path') {
        setPathPanelWidth(clamp(event.clientX - bounds.left, 220, 340));
      } else {
        setTutorPanelWidth(clamp(bounds.right - event.clientX, 260, 380));
      }
    };
    const handleMouseUp = () => setResizingPanel(null);

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [resizingPanel]);

  const activeLesson = getAcademyLessonById(activeLessonId) || getFirstAcademyLesson();
  const activeModule = getAcademyModuleByLessonId(activeLesson.id);
  const nextLesson = getNextAcademyLesson(activeLesson.id);
  const completed = progress.completedLessonIds.includes(activeLesson.id);
  const completionPct = getCompletionPct(progress);

  const snapshot: AcademySnapshot = useMemo(() => ({
    tool: activeLesson.tool,
    lessonId: activeLesson.id,
    pricing: {
      stock: pricingParams.stock,
      strike: pricingParams.strike,
      dte: pricingParams.dte,
      volatility: pricingParams.vol,
      type: pricingParams.type,
    },
    surface: {
      strike: surfaceParams.strike,
      volatility: surfaceParams.vol,
      rate: surfaceParams.rate,
      type: surfaceParams.type,
    },
    lab: labSnapshot,
  }), [activeLesson.id, activeLesson.tool, labSnapshot, pricingParams, surfaceParams]);

  const runtimeSnapshot: AcademyRuntimeSnapshot = useMemo(() => sanitizeAcademyRuntimeSnapshot({
    ...snapshot,
    dataMode: activeLesson.manifest.dataPolicy.mode === 'real_first'
      ? 'fallback'
      : activeLesson.manifest.dataPolicy.fallbackMode,
    selectedChartPoint,
    recentEvents: runtimeEvents,
  }), [activeLesson.manifest.dataPolicy.fallbackMode, activeLesson.manifest.dataPolicy.mode, runtimeEvents, selectedChartPoint, snapshot]);

  const recordRuntimeEvent = (event: AcademyInteractionEventInput) => {
    const chartPoint = extractChartPointFromEvent(event);
    if (chartPoint) {
      setSelectedChartPoint(sanitizeAcademyRuntimeSnapshot({ selectedChartPoint: chartPoint }).selectedChartPoint);
    }
    const nextEvent = createAcademyInteractionEvent({
      ...event,
      lessonId: event.lessonId || activeLesson.id,
    });
    setRuntimeEvents((current) => trimAcademyInteractionEvents([...current, nextEvent]));
  };

  const selectLesson = (lesson: AcademyLesson) => {
    setActiveLessonId(lesson.id);
    setFeedback(null);
    setAgentGuidance(null);
    setAgentDemoStatus('');
    setAnswer('');
    setSelectedChartPoint(undefined);
    const nextProgress = saveAcademyProgress({ ...progress, lastLessonId: lesson.id });
    setProgress(nextProgress);
    recordRuntimeEvent({
      lessonId: lesson.id,
      type: 'lesson_opened',
      source: 'workspace',
      summary: `Opened lesson ${lesson.id}`,
      metadata: { moduleId: lesson.moduleId, tool: lesson.tool },
    });
  };

  const resetProgress = () => {
    const nextProgress = resetAcademyProgress();
    setProgress(nextProgress);
    setActiveLessonId(nextProgress.lastLessonId);
    setFeedback(null);
    setAgentGuidance(null);
    setAgentDemoStatus('');
    setRuntimeEvents([]);
    setSelectedChartPoint(undefined);
    setAnswer('');
  };

  const localAgentFallback = (): AcademyAgentGuidance => ({
    observations: [
      language === 'zh'
        ? `当前课程工具：${activeLesson.tool}`
        : `Current lesson tool: ${activeLesson.tool}`,
    ],
    diagnosis: language === 'zh'
      ? 'Agent 服务暂时不可用。请继续围绕课程目标调整参数，并说明价格、时间、波动率或风险边界的变化。'
      : 'Agent service is temporarily unavailable. Continue adjusting the lesson parameters and explain the change in price, time, volatility, or risk boundary.',
    nextTeachingMove: language === 'zh'
      ? '做一次参数对比，并用自己的话解释变化。'
      : 'Make one parameter comparison and explain the change in your own words.',
    safetyNotes: [
      language === 'zh' ? '仅供学习研究使用，不构成投资建议或交易指令。' : 'For educational use only. Not investment advice or a trading instruction.',
    ],
  });

  const requestAgentGuidance = async () => {
    setIsAgentThinking(true);
    setAgentDemoStatus('');
    recordRuntimeEvent({
      type: 'agent_guidance_requested',
      source: 'agent',
      summary: `Requested Agent guidance for ${activeLesson.id}`,
      metadata: { dataMode: runtimeSnapshot.dataMode },
    });
    try {
      const result = await callAcademyAgent({
        language,
        lessonId: activeLesson.id,
        intent: 'observe',
        lessonManifest: activeLesson.manifest,
        runtimeSnapshot,
        recentEvents: runtimeEvents,
        progressSummary: {
          completedLessonIds: progress.completedLessonIds,
          masteryByConcept: progress.masteryByConcept,
          mistakePatterns: progress.mistakePatterns,
        },
      });
      setAgentGuidance(result?.guidance || localAgentFallback());
    } finally {
      setIsAgentThinking(false);
    }
  };

  const applyAgentDemoAction = (action: AcademyAgentDemoAction) => {
    if (action.kind === 'set_pricing_params' || action.kind === 'select_option_type') {
      const payload = action.payload || {};
      onPricingParamsChange({
        stock: Number.isFinite(Number(payload.stock)) ? Number(payload.stock) : pricingParams.stock,
        strike: Number.isFinite(Number(payload.strike)) ? Number(payload.strike) : pricingParams.strike,
        dte: Number.isFinite(Number(payload.dte)) ? Number(payload.dte) : pricingParams.dte,
        vol: Number.isFinite(Number(payload.volatility)) ? Number(payload.volatility) : pricingParams.vol,
        type: payload.type === 'put' || payload.type === 'call' ? payload.type : pricingParams.type,
      });
    } else if (action.kind === 'open_lesson' && typeof action.payload?.lessonId === 'string') {
      const lesson = getAcademyLessonById(action.payload.lessonId);
      if (lesson) selectLesson(lesson);
    }

    recordRuntimeEvent({
      type: 'agent_demo_applied',
      source: 'agent',
      summary: action.label || action.kind,
      metadata: { kind: action.kind, payload: action.payload },
    });
    setAgentDemoStatus(t(language, 'academy.agentDemoApplied'));
  };

  const submitExercise = async () => {
    setIsSubmitting(true);
    try {
      const result = await callAcademyTutor({
        language,
        lessonId: activeLesson.id,
        intent: activeLesson.tool === 'game' ? 'coach' : 'grade',
        userAnswer: answer,
        academySnapshot: snapshot,
        progressSummary: {
          completedLessonIds: progress.completedLessonIds,
          masteryByConcept: progress.masteryByConcept,
          mistakePatterns: progress.mistakePatterns,
        },
      });
      const nextFeedback = result?.feedback || localFallbackFeedback(language);
      const normalizedFeedback = {
        ...nextFeedback,
        passed: nextFeedback.passed && nextFeedback.score >= activeLesson.passingScore,
      };
      setFeedback(normalizedFeedback);
      const nextProgress = markAcademyLessonComplete(progress, {
        lessonId: activeLesson.id,
        score: normalizedFeedback.score,
        concepts: activeLesson.exercise.expectedConcepts,
        misconceptions: normalizedFeedback.misconceptions,
      });
      setProgress(saveAcademyProgress(nextProgress));
      recordRuntimeEvent({
        type: 'answer_submitted',
        source: 'exercise',
        summary: `Submitted answer for ${activeLesson.id}`,
        metadata: {
          score: normalizedFeedback.score,
          passed: normalizedFeedback.passed,
          misconceptions: normalizedFeedback.misconceptions,
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderInteractiveTool = () => {
    if (activeLesson.tool === 'pricing') {
      return (
        <PricingView
          language={language}
          onShowChainModal={onShowChainModal}
          initialStock={pricingParams.stock}
          initialStrike={pricingParams.strike}
          initialDte={pricingParams.dte}
          initialVol={pricingParams.vol}
          initialType={pricingParams.type}
          onParamsChange={onPricingParamsChange}
          onInteractionEvent={recordRuntimeEvent}
        />
      );
    }
    if (activeLesson.tool === 'surface') {
      return (
        <SurfaceView
          language={language}
          showChainModal={false}
          onShowChainModal={onShowChainModal}
          selectedContractInfo={selectedContractInfo}
          onContractSelect={onContractSelect}
          initialStrike={surfaceParams.strike}
          initialVol={surfaceParams.vol}
          initialType={surfaceParams.type}
          initialRate={surfaceParams.rate}
          onParamsChange={onSurfaceParamsChange}
          onInteractionEvent={recordRuntimeEvent}
        />
      );
    }
    if (activeLesson.tool === 'lab') return <LabView language={language} onSnapshotChange={setLabSnapshot} onInteractionEvent={recordRuntimeEvent} />;
    if (activeLesson.tool === 'game') return <GameView language={language} onInteractionEvent={recordRuntimeEvent} />;
    return <PlaybookView language={language} onInteractionEvent={recordRuntimeEvent} />;
  };

  const workspaceGridStyle = {
    '--academy-xl-cols': isPathPanelOpen ? 'minmax(220px, 280px) minmax(0, 1fr)' : 'minmax(0, 1fr)',
    '--academy-2xl-cols': [
      isPathPanelOpen ? `${pathPanelWidth}px` : '',
      'minmax(0, 1fr)',
      isTutorPanelOpen ? `${tutorPanelWidth}px` : '',
    ].filter(Boolean).join(' '),
  } as React.CSSProperties;

  const tutorPlacementClass = isPathPanelOpen
    ? 'xl:col-start-2 2xl:col-start-3'
    : 'xl:col-start-1 2xl:col-start-2';

  const renderPathPanel = () => (
    <aside className="relative min-w-0 rounded-2xl border border-white/10 bg-slate-900/55 p-4 2xl:sticky 2xl:top-4 2xl:max-h-[calc(100vh-170px)] 2xl:overflow-y-auto">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-300">
            {t(language, 'academy.workspacePath')}
          </div>
          <div className="mt-1 text-sm font-bold text-white">{completionPct}%</div>
        </div>
        <div className="flex flex-shrink-0 gap-2">
          <button
            onClick={resetProgress}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:bg-white/5 hover:text-white"
            title={t(language, 'academy.resetProgress')}
            aria-label={t(language, 'academy.resetProgress')}
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            onClick={() => setIsPathPanelOpen(false)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:bg-white/5 hover:text-white"
            title={t(language, 'common.collapseSidebar')}
            aria-label={t(language, 'common.collapseSidebar')}
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="mb-5 h-2 overflow-hidden rounded-full border border-white/5 bg-slate-950">
        <div className="h-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400" style={{ width: `${completionPct}%` }} />
      </div>

      <div className="space-y-5">
        {ACADEMY_CURRICULUM.modules.map((module) => (
          <div key={module.id}>
            <div className="mb-2 flex items-center gap-2">
              <GraduationCap className="h-3.5 w-3.5 text-indigo-300" />
              <div className="truncate text-xs font-bold uppercase tracking-wide text-slate-300">
                {t(language, module.titleKey)}
              </div>
            </div>
            <div className="space-y-2">
              {module.lessons.map((lesson) => {
                const isCompleted = progress.completedLessonIds.includes(lesson.id);
                const isActive = lesson.id === activeLesson.id;
                return (
                  <button
                    key={lesson.id}
                    onClick={() => selectLesson(lesson)}
                    className={`w-full rounded-xl border px-3 py-2.5 text-left transition-all ${lessonToneClass(isCompleted, isActive)}`}
                  >
                    <div className="flex items-center gap-2">
                      {isCompleted ? <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-emerald-300" /> : <Circle className="h-4 w-4 flex-shrink-0 text-slate-500" />}
                      <span className="min-w-0 text-sm font-semibold leading-tight">{t(language, lesson.titleKey)}</span>
                    </div>
                    <div className="mt-1 pl-6 text-[10px] font-bold uppercase text-slate-500">
                      {lesson.estimatedMinutes}m · {lesson.tool}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onMouseDown={() => setResizingPanel('path')}
        className="absolute -right-3 top-0 hidden h-full w-4 cursor-col-resize items-center justify-center text-slate-600 hover:text-indigo-300 2xl:flex"
        aria-label={t(language, 'academy.workspacePath')}
        title={t(language, 'academy.workspacePath')}
      >
        <GripVertical className="h-5 w-5" />
      </button>
    </aside>
  );

  const renderTutorPanel = () => (
    <aside className="relative min-w-0 rounded-2xl border border-white/10 bg-slate-900/60 p-4 2xl:sticky 2xl:top-4 2xl:max-h-[calc(100vh-170px)] 2xl:overflow-y-auto">
      <button
        type="button"
        onMouseDown={() => setResizingPanel('tutor')}
        className="absolute -left-3 top-0 hidden h-full w-4 cursor-col-resize items-center justify-center text-slate-600 hover:text-indigo-300 2xl:flex"
        aria-label={t(language, 'academy.tutorTitle')}
        title={t(language, 'academy.tutorTitle')}
      >
        <GripVertical className="h-5 w-5" />
      </button>

      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="rounded-xl bg-indigo-500/15 p-2 text-indigo-300">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-white">{t(language, 'academy.tutorTitle')}</div>
            <div className="truncate text-[11px] text-slate-500">{t(language, 'academy.tutorSubtitle')}</div>
          </div>
        </div>
        <button
          onClick={() => setIsTutorPanelOpen(false)}
          className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:bg-white/5 hover:text-white"
          title={t(language, 'common.collapseSidebar')}
          aria-label={t(language, 'common.collapseSidebar')}
        >
          <PanelRightClose className="h-4 w-4" />
        </button>
      </div>

      <div className="mb-4 rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-3">
        <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase text-indigo-200">
          <Lightbulb className="h-3.5 w-3.5" />
          {t(language, 'academy.exercise')}
        </div>
        <p className="text-sm leading-relaxed text-slate-200">{t(language, activeLesson.exercise.promptKey)}</p>
      </div>

      <div className="mb-4 rounded-xl border border-cyan-500/20 bg-cyan-500/10 p-3">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-bold uppercase text-cyan-200">{t(language, 'academy.agentTitle')}</div>
            <div className="mt-0.5 text-[11px] text-slate-400">{t(language, 'academy.agentSubtitle')}</div>
          </div>
          <button
            onClick={requestAgentGuidance}
            disabled={isAgentThinking}
            className="flex flex-shrink-0 items-center gap-2 rounded-lg border border-cyan-400/20 bg-slate-950/40 px-3 py-2 text-[11px] font-bold text-cyan-100 hover:bg-cyan-500/10 disabled:opacity-50"
          >
            {isAgentThinking ? <Sparkles className="h-3.5 w-3.5 animate-pulse" /> : <BrainCircuit className="h-3.5 w-3.5" />}
            {isAgentThinking ? t(language, 'academy.agentThinking') : t(language, 'academy.askAgent')}
          </button>
        </div>
        {agentGuidance && (
          <div className="space-y-3">
            {agentGuidance.observations.length > 0 && (
              <div>
                <div className="mb-1 text-[10px] font-bold uppercase text-slate-400">{t(language, 'academy.agentObservations')}</div>
                <ul className="space-y-1 text-xs leading-relaxed text-slate-300">
                  {agentGuidance.observations.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
            )}
            <div>
              <div className="mb-1 text-[10px] font-bold uppercase text-slate-400">{t(language, 'academy.agentDiagnosis')}</div>
              <p className="text-xs leading-relaxed text-slate-300">{agentGuidance.diagnosis}</p>
            </div>
            <div>
              <div className="mb-1 text-[10px] font-bold uppercase text-slate-400">{t(language, 'academy.agentTeachingMove')}</div>
              <p className="text-xs leading-relaxed text-slate-300">{agentGuidance.nextTeachingMove}</p>
            </div>
            {agentGuidance.demoAction && (
              <div className="rounded-lg border border-white/10 bg-slate-950/45 p-2">
                <div className="mb-1 text-[10px] font-bold uppercase text-cyan-200">{t(language, 'academy.agentDemoAction')}</div>
                <p className="text-xs leading-relaxed text-slate-300">{agentGuidance.demoAction.rationale || agentGuidance.demoAction.label}</p>
                <button
                  onClick={() => applyAgentDemoAction(agentGuidance.demoAction as AcademyAgentDemoAction)}
                  className="mt-2 rounded-lg border border-cyan-400/20 px-3 py-2 text-[11px] font-bold text-cyan-100 hover:bg-cyan-500/10"
                >
                  {t(language, 'academy.applyAgentDemo')}
                </button>
                {agentDemoStatus && <div className="mt-2 text-[11px] text-emerald-300">{agentDemoStatus}</div>}
              </div>
            )}
          </div>
        )}
      </div>

      <textarea
        value={answer}
        onChange={(event) => setAnswer(event.target.value)}
        className="min-h-[130px] w-full resize-none rounded-xl border border-white/10 bg-slate-950/70 p-3 text-sm text-white outline-none focus:border-indigo-400/50"
        placeholder={t(language, 'academy.answerPlaceholder')}
      />

      <button
        onClick={submitExercise}
        disabled={isSubmitting || !answer.trim()}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white transition-colors hover:bg-indigo-500 disabled:opacity-50 disabled:hover:bg-indigo-600"
      >
        {isSubmitting ? <Sparkles className="h-4 w-4 animate-pulse" /> : <BrainCircuit className="h-4 w-4" />}
        {isSubmitting ? t(language, 'academy.tutorThinking') : t(language, 'academy.submitExercise')}
      </button>

      {feedback && (
        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-white/10 bg-slate-950/50 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-400">{t(language, 'academy.score')}</span>
              <span className={`text-lg font-black ${feedback.passed ? 'text-emerald-300' : 'text-amber-300'}`}>{feedback.score}</span>
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-300">{feedback.explanation}</p>
          </div>
          <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/10 p-3">
            <div className="mb-1 text-xs font-bold uppercase text-cyan-200">{t(language, 'academy.hint')}</div>
            <p className="text-sm text-slate-300">{feedback.hint}</p>
          </div>
          {feedback.misconceptions.length > 0 && (
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3">
              <div className="mb-1 text-xs font-bold uppercase text-amber-200">{t(language, 'academy.misconceptions')}</div>
              <ul className="space-y-1 text-sm text-slate-300">
                {feedback.misconceptions.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          )}
          <div className="rounded-xl border border-white/10 bg-slate-950/40 p-3">
            <div className="mb-1 text-xs font-bold uppercase text-slate-400">{t(language, 'academy.nextAction')}</div>
            <p className="text-sm text-slate-300">{feedback.nextAction}</p>
          </div>
        </div>
      )}

      <div className="mt-4 flex gap-2">
        <button
          onClick={() => {
            if (nextLesson) selectLesson(nextLesson);
          }}
          disabled={!nextLesson}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 py-2.5 text-xs font-bold text-slate-300 hover:bg-white/5 hover:text-white disabled:opacity-40"
        >
          {t(language, 'academy.nextLesson')} <ArrowRight className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => {
            setAnswer(t(language, activeLesson.exercise.sampleAnswerKey));
          }}
          className="rounded-xl border border-white/10 px-3 py-2.5 text-xs font-bold text-slate-400 hover:bg-white/5 hover:text-white"
          title={t(language, activeLesson.exercise.sampleAnswerKey)}
          aria-label={t(language, activeLesson.exercise.sampleAnswerKey)}
        >
          <BookOpen className="h-3.5 w-3.5" />
        </button>
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-slate-500">
        {t(language, 'academy.tutorDisclaimer')}
      </p>
    </aside>
  );

  return (
    <div ref={workspaceRef} className="space-y-5">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {!isPathPanelOpen && (
          <button
            type="button"
            onClick={() => setIsPathPanelOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-slate-900/70 text-slate-400 hover:bg-white/5 hover:text-white"
            title={t(language, 'academy.workspacePath')}
            aria-label={t(language, 'academy.workspacePath')}
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        )}
        {!isTutorPanelOpen && (
          <button
            type="button"
            onClick={() => setIsTutorPanelOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-slate-900/70 text-slate-400 hover:bg-white/5 hover:text-white"
            title={t(language, 'academy.tutorTitle')}
            aria-label={t(language, 'academy.tutorTitle')}
          >
            <PanelRightOpen className="h-4 w-4" />
          </button>
        )}
      </div>

      <div
        className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[var(--academy-xl-cols)] xl:gap-6 2xl:grid-cols-[var(--academy-2xl-cols)]"
        style={workspaceGridStyle}
      >
        {isPathPanelOpen && renderPathPanel()}

        <main className="min-w-0 space-y-6">
          <section className="rounded-2xl border border-white/10 bg-slate-900/45 p-5 md:p-6">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
              <div className="min-w-0">
                <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300">
                  {activeModule ? t(language, activeModule.titleKey) : t(language, 'academy.workspacePath')}
                </div>
                <h2 className="text-2xl font-bold text-white">{t(language, activeLesson.titleKey)}</h2>
                <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-400">{t(language, activeLesson.summaryKey)}</p>
              </div>
              <div className={`w-fit flex-shrink-0 rounded-lg border px-3 py-1.5 text-xs font-bold ${completed ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-amber-500/30 bg-amber-500/10 text-amber-300'}`}>
                {completed ? t(language, 'academy.lessonCompleted') : t(language, 'academy.lessonInProgress')}
              </div>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-2">
              {activeLesson.objectiveKeys.map((key) => (
                <div key={key} className="flex items-start gap-2 rounded-xl border border-white/5 bg-slate-950/40 p-3">
                  <Target className="mt-0.5 h-4 w-4 flex-shrink-0 text-indigo-300" />
                  <span className="text-sm leading-6 text-slate-300">{t(language, key)}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 rounded-xl border border-cyan-500/15 bg-cyan-500/5 p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-bold uppercase tracking-[0.14em] text-cyan-200">
                  {t(language, 'academy.interactiveTask')}
                </div>
                <div className="rounded border border-cyan-500/20 bg-slate-950/50 px-2 py-1 text-[10px] font-bold uppercase text-cyan-200">
                  {t(language, 'academy.dataModeLabel')}: {t(language, `academy.dataMode.${runtimeSnapshot.dataMode || 'simulation'}`)}
                </div>
              </div>
              <p className="text-sm leading-6 text-slate-300">{t(language, activeLesson.manifest.taskKey)}</p>
              <div className="mt-3 grid gap-2 md:grid-cols-3">
                {activeLesson.manifest.interactionChecklistKeys.map((key) => (
                  <div key={key} className="rounded-lg border border-white/5 bg-slate-950/35 p-2 text-xs leading-5 text-slate-400">
                    {t(language, key)}
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs leading-5 text-cyan-100/80">{t(language, activeLesson.manifest.agentFocusKey)}</p>
            </div>
            <div className="mt-5">
              <RemotionLessonPlayer language={language} lesson={activeLesson} snapshot={runtimeSnapshot} onInteractionEvent={recordRuntimeEvent} />
            </div>
          </section>

          <section className="min-h-[520px] min-w-0">
            {renderInteractiveTool()}
          </section>
        </main>

        {isTutorPanelOpen && (
          <div className={`${tutorPlacementClass} xl:row-start-2 2xl:row-start-1`}>
            {renderTutorPanel()}
          </div>
        )}
      </div>
    </div>
  );
};

export default AcademyWorkspace;
