import type { Language } from '../i18n';

export type AcademyToolKind = 'playbook' | 'pricing' | 'surface' | 'lab' | 'game';

export type AcademyDifficulty = 'foundation' | 'core' | 'advanced' | 'scenario';

export type AcademyDataMode = 'real' | 'fallback' | 'simulation';

export type AcademyDataPolicyMode = 'real_first' | 'simulation' | 'historical';

export type AcademyInteractionEventType =
  | 'lesson_opened'
  | 'slider_changed'
  | 'chart_hovered'
  | 'chart_clicked'
  | 'contract_loaded'
  | 'strategy_leg_added'
  | 'strategy_leg_updated'
  | 'strategy_leg_removed'
  | 'trade_opened'
  | 'trade_closed'
  | 'answer_submitted'
  | 'agent_guidance_requested'
  | 'agent_demo_applied'
  | 'remotion_scene_viewed';

export type AcademyInteractionSource = AcademyToolKind | 'workspace' | 'chart' | 'agent' | 'exercise' | 'remotion';

export interface AcademyInteractionEvent {
  id: string;
  lessonId: string;
  type: AcademyInteractionEventType;
  source: AcademyInteractionSource;
  summary: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

export type AcademyInteractionEventInput = Omit<
  AcademyInteractionEvent,
  'id' | 'timestamp' | 'lessonId'
> & {
  id?: string;
  timestamp?: string;
  lessonId?: string;
};

export type AcademyInteractiveBlockKind =
  | 'concept'
  | 'chart'
  | 'simulator'
  | 'remotion'
  | 'exercise'
  | 'agent_checkpoint';

export interface AcademyInteractiveBlock {
  id: string;
  kind: AcademyInteractiveBlockKind;
  titleKey: string;
  descriptionKey?: string;
  tool?: AcademyToolKind;
  dataMode?: AcademyDataMode;
}

export interface AcademyDataPolicy {
  mode: AcademyDataPolicyMode;
  preferredSource: 'options_chain' | 'market_history' | 'scenario_fixture' | 'pricing_model' | 'concept_simulation';
  fallbackMode: AcademyDataMode;
  requiresCredentials?: string[];
}

export interface AcademyAcceptanceCriterion {
  id: string;
  descriptionKey: string;
  eventTypes: AcademyInteractionEventType[];
  required: boolean;
}

export interface AcademyRemotionScene {
  id: string;
  titleKey: string;
  focusConcept: string;
  eventType: 'remotion_scene_viewed';
  durationFrames: number;
}

export type AcademyAgentDemoActionKind =
  | 'set_pricing_params'
  | 'select_option_type'
  | 'highlight_chart_region'
  | 'add_strategy_leg'
  | 'set_game_speed'
  | 'open_lesson';

export interface AcademyAgentDemoAction {
  kind: AcademyAgentDemoActionKind;
  labelKey?: string;
  label?: string;
  rationaleKey?: string;
  rationale?: string;
  payload?: Record<string, unknown>;
}

export interface AcademyLessonAgentPlan {
  objectives: string[];
  observe: AcademyInteractionEventType[];
  misconceptionChecks: string[];
}

export interface AcademyLessonManifest {
  concepts: string[];
  taskKey: string;
  interactionChecklistKeys: string[];
  agentFocusKey: string;
  interactiveBlocks: AcademyInteractiveBlock[];
  dataPolicy: AcademyDataPolicy;
  agent: AcademyLessonAgentPlan;
  assessmentRubric: string[];
  remotionCompositionId: string;
  remotionScene: AcademyRemotionScene;
  acceptanceCriteria: AcademyAcceptanceCriterion[];
  demoActions: AcademyAgentDemoAction[];
}

export interface AcademyExercise {
  id: string;
  promptKey: string;
  expectedConcepts: string[];
  sampleAnswerKey: string;
}

export interface AcademyLesson {
  id: string;
  moduleId: string;
  titleKey: string;
  summaryKey: string;
  objectiveKeys: string[];
  tool: AcademyToolKind;
  difficulty: AcademyDifficulty;
  estimatedMinutes: number;
  prerequisiteLessonIds: string[];
  exercise: AcademyExercise;
  passingScore: number;
  manifest: AcademyLessonManifest;
}

export interface AcademyModule {
  id: string;
  titleKey: string;
  descriptionKey: string;
  lessons: AcademyLesson[];
}

export interface AcademyCurriculum {
  modules: AcademyModule[];
}

export interface AcademyLessonAttempt {
  lessonId: string;
  score: number;
  passed: boolean;
  misconceptions: string[];
  attemptedAt: string;
}

export interface AcademyProgress {
  version: 1;
  completedLessonIds: string[];
  lessonAttempts: AcademyLessonAttempt[];
  masteryByConcept: Record<string, number>;
  mistakePatterns: string[];
  lastLessonId: string;
  updatedAt: string;
}

export interface AcademySnapshot {
  tool?: AcademyToolKind;
  lessonId?: string;
  selectedStrategyId?: string;
  pricing?: {
    stock?: number;
    strike?: number;
    dte?: number;
    volatility?: number;
    type?: 'call' | 'put';
  };
  surface?: {
    strike?: number;
    volatility?: number;
    rate?: number;
    type?: 'call' | 'put';
  };
  lab?: {
    stockPrice?: number;
    dte?: number;
    iv?: number;
    legCount?: number;
    netGreeks?: Record<string, number>;
  };
  game?: {
    finalPnL?: number;
    tradeCount?: number;
    lastEvent?: string;
  };
}

export interface AcademyRuntimeSnapshot extends AcademySnapshot {
  dataMode?: AcademyDataMode;
  activeInteractiveBlockId?: string;
  selectedChartPoint?: Record<string, unknown>;
  recentEvents?: AcademyInteractionEvent[];
}

export interface AcademyTutorRequest {
  language: Language;
  lessonId: string;
  intent?: 'explain' | 'hint' | 'grade' | 'coach';
  userAnswer?: string;
  academySnapshot?: AcademySnapshot | Record<string, unknown>;
  progressSummary?: Partial<AcademyProgress> | Record<string, unknown>;
}

export interface AcademyTutorFeedback {
  explanation: string;
  hint: string;
  score: number;
  passed: boolean;
  misconceptions: string[];
  nextAction: string;
  safetyNotes: string[];
}

export interface AcademyTutorResponse {
  ok: boolean;
  feedback: AcademyTutorFeedback;
  modelRoute: {
    provider: 'gemini' | 'deepseek' | 'local' | 'none';
    model?: string;
    role: 'academy_tutor';
    reason: string;
    requiresApiKey: boolean;
  };
  warnings: string[];
  error?: string;
}

export interface AcademyAgentRequest {
  language: Language;
  lessonId: string;
  intent?: 'observe' | 'hint' | 'demo' | 'debrief';
  lessonManifest?: AcademyLessonManifest | Record<string, unknown>;
  runtimeSnapshot?: AcademyRuntimeSnapshot | Record<string, unknown>;
  recentEvents?: AcademyInteractionEvent[] | Record<string, unknown>[];
  progressSummary?: Partial<AcademyProgress> | Record<string, unknown>;
}

export interface AcademyAgentGuidance {
  observations: string[];
  diagnosis: string;
  nextTeachingMove: string;
  demoAction?: AcademyAgentDemoAction;
  safetyNotes: string[];
}

export interface AcademyAgentResponse {
  ok: boolean;
  guidance: AcademyAgentGuidance;
  modelRoute: {
    provider: 'gemini' | 'deepseek' | 'local' | 'none';
    model?: string;
    role: 'academy_agent';
    reason: string;
    requiresApiKey: boolean;
  };
  warnings: string[];
  error?: string;
}
