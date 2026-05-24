import type {
  AcademyAgentDemoAction,
  AcademyCurriculum,
  AcademyInteractionEventType,
  AcademyLesson,
  AcademyLessonManifest,
  AcademyModule,
  AcademyToolKind,
} from './academyTypes';

const dataPolicyForTool = (tool: AcademyToolKind, lessonId: string): AcademyLessonManifest['dataPolicy'] => {
  if (tool === 'game') {
    return {
      mode: 'historical',
      preferredSource: 'scenario_fixture',
      fallbackMode: 'simulation',
    };
  }

  if (tool === 'playbook') {
    return {
      mode: 'simulation',
      preferredSource: 'concept_simulation',
      fallbackMode: 'simulation',
    };
  }

  return {
    mode: 'real_first',
    preferredSource: lessonId === 'surface-skew-term' ? 'options_chain' : 'pricing_model',
    fallbackMode: 'simulation',
    requiresCredentials: lessonId === 'surface-skew-term' || tool === 'lab' ? ['market_data'] : undefined,
  };
};

const observeEventsForTool = (tool: AcademyToolKind): AcademyInteractionEventType[] => {
  const base: AcademyInteractionEventType[] = [
    'remotion_scene_viewed',
    'agent_guidance_requested',
    'answer_submitted',
    'agent_demo_applied',
  ];
  if (tool === 'pricing') return [...base, 'slider_changed', 'chart_hovered', 'chart_clicked', 'contract_loaded'];
  if (tool === 'surface') return [...base, 'contract_loaded', 'slider_changed', 'chart_hovered', 'chart_clicked'];
  if (tool === 'lab') return [...base, 'strategy_leg_added', 'strategy_leg_updated', 'strategy_leg_removed', 'chart_clicked'];
  if (tool === 'game') return [...base, 'trade_opened', 'trade_closed', 'chart_clicked', 'lesson_opened'];
  return [...base, 'lesson_opened', 'chart_clicked'];
};

const primaryInteractionForTool = (tool: AcademyToolKind): AcademyInteractionEventType => {
  if (tool === 'pricing' || tool === 'surface') return 'slider_changed';
  if (tool === 'lab') return 'strategy_leg_added';
  if (tool === 'game') return 'trade_closed';
  return 'chart_clicked';
};

const demoActionForTool = (tool: AcademyToolKind, lessonId: string): AcademyAgentDemoAction => {
  if (tool === 'pricing') {
    return {
      kind: 'set_pricing_params',
      label: 'Show parameter contrast',
      rationale: 'Demonstrate how price changes when time, volatility, or moneyness changes.',
      payload: lessonId === 'theta-time-decay'
        ? { dte: 7 }
        : lessonId === 'vega-volatility'
          ? { volatility: 0.65 }
          : { stock: 105, strike: 100 },
    };
  }

  if (tool === 'surface') {
    return {
      kind: 'highlight_chart_region',
      label: 'Highlight skew and term structure',
      rationale: 'Point attention to how moneyness and expiration interact on the surface.',
      payload: { region: 'skew-term-cross-section' },
    };
  }

  if (tool === 'lab') {
    return {
      kind: 'add_strategy_leg',
      label: 'Add the protective spread leg',
      rationale: 'Show how a second leg caps risk and changes breakeven.',
      payload: { type: 'call', action: 'sell', strikeOffset: 10 },
    };
  }

  if (tool === 'game') {
    return {
      kind: 'set_game_speed',
      label: 'Replay the volatility event slowly',
      rationale: 'Slow down the scenario around news and volatility changes.',
      payload: { speed: 0.5 },
    };
  }

  return {
    kind: 'highlight_chart_region',
    label: 'Highlight the key concept',
    rationale: 'Focus the learner on the current lesson concept before changing tools.',
    payload: { concept: lessonId },
  };
};

const createManifest = (
  lesson: Omit<AcademyLesson, 'passingScore' | 'estimatedMinutes' | 'prerequisiteLessonIds' | 'manifest'> & {
    objectiveKeys: string[];
  },
  override?: Partial<AcademyLessonManifest>,
): AcademyLessonManifest => {
  const base: AcademyLessonManifest = {
    concepts: lesson.exercise.expectedConcepts,
    taskKey: `academy.lessonModules.${lesson.id}.task`,
    interactionChecklistKeys: [
      `academy.lessonModules.${lesson.id}.checklist1`,
      `academy.lessonModules.${lesson.id}.checklist2`,
      `academy.lessonModules.${lesson.id}.checklist3`,
    ],
    agentFocusKey: `academy.lessonModules.${lesson.id}.agentFocus`,
    interactiveBlocks: [
      {
        id: `${lesson.id}-concept`,
        kind: 'concept',
        titleKey: lesson.titleKey,
        descriptionKey: lesson.summaryKey,
      },
      {
        id: `${lesson.id}-${lesson.tool}`,
        kind: lesson.tool === 'playbook' ? 'chart' : 'simulator',
        titleKey: lesson.titleKey,
        descriptionKey: lesson.summaryKey,
        tool: lesson.tool,
        dataMode: lesson.tool === 'playbook' || lesson.tool === 'game' ? 'simulation' : 'fallback',
      },
      {
        id: `${lesson.id}-agent-checkpoint`,
        kind: 'agent_checkpoint',
        titleKey: 'academy.tutorTitle',
        descriptionKey: 'academy.tutorSubtitle',
      },
    ],
    dataPolicy: dataPolicyForTool(lesson.tool, lesson.id),
    agent: {
      objectives: lesson.objectiveKeys,
      observe: observeEventsForTool(lesson.tool),
      misconceptionChecks: lesson.exercise.expectedConcepts,
    },
    assessmentRubric: lesson.exercise.expectedConcepts,
    remotionCompositionId: `academy-${lesson.id}`,
    remotionScene: {
      id: `${lesson.id}-scene`,
      titleKey: lesson.titleKey,
      focusConcept: lesson.exercise.expectedConcepts[0] || lesson.id,
      eventType: 'remotion_scene_viewed',
      durationFrames: 150,
    },
    acceptanceCriteria: [
      {
        id: `${lesson.id}-watch-remotion`,
        descriptionKey: 'academy.acceptance.watchRemotion',
        eventTypes: ['remotion_scene_viewed'],
        required: true,
      },
      {
        id: `${lesson.id}-interact-tool`,
        descriptionKey: 'academy.acceptance.interactTool',
        eventTypes: [primaryInteractionForTool(lesson.tool)],
        required: true,
      },
      {
        id: `${lesson.id}-ask-agent`,
        descriptionKey: 'academy.acceptance.askAgent',
        eventTypes: ['agent_guidance_requested'],
        required: true,
      },
      {
        id: `${lesson.id}-submit-exercise`,
        descriptionKey: 'academy.acceptance.submitExercise',
        eventTypes: ['answer_submitted'],
        required: true,
      },
    ],
    demoActions: [demoActionForTool(lesson.tool, lesson.id)],
  };

  return {
    ...base,
    ...override,
    dataPolicy: {
      ...base.dataPolicy,
      ...override?.dataPolicy,
    },
    agent: {
      ...base.agent,
      ...override?.agent,
    },
    interactiveBlocks: override?.interactiveBlocks || base.interactiveBlocks,
    demoActions: override?.demoActions || base.demoActions,
    remotionScene: {
      ...base.remotionScene,
      ...override?.remotionScene,
    },
    acceptanceCriteria: override?.acceptanceCriteria || base.acceptanceCriteria,
  };
};

const createLesson = (
  input: Omit<AcademyLesson, 'passingScore' | 'estimatedMinutes' | 'prerequisiteLessonIds' | 'manifest'> & {
    passingScore?: number;
    estimatedMinutes?: number;
    prerequisiteLessonIds?: string[];
    manifest?: Partial<AcademyLessonManifest>;
  },
): AcademyLesson => ({
  passingScore: input.passingScore ?? 70,
  estimatedMinutes: input.estimatedMinutes ?? 12,
  prerequisiteLessonIds: input.prerequisiteLessonIds ?? [],
  ...input,
  manifest: createManifest(input, input.manifest),
});

const modules: AcademyModule[] = [
  {
    id: 'options-basics',
    titleKey: 'academy.curriculum.optionsBasics.title',
    descriptionKey: 'academy.curriculum.optionsBasics.description',
    lessons: [
      createLesson({
        id: 'options-premium-basics',
        moduleId: 'options-basics',
        titleKey: 'academy.lessons.optionsPremium.title',
        summaryKey: 'academy.lessons.optionsPremium.summary',
        objectiveKeys: [
          'academy.lessons.optionsPremium.objective1',
          'academy.lessons.optionsPremium.objective2',
        ],
        tool: 'playbook',
        difficulty: 'foundation',
        exercise: {
          id: 'exercise-options-premium',
          promptKey: 'academy.exercises.optionsPremium.prompt',
          expectedConcepts: ['premium', 'intrinsic', 'extrinsic'],
          sampleAnswerKey: 'academy.exercises.optionsPremium.sample',
        },
      }),
      createLesson({
        id: 'moneyness-breakeven',
        moduleId: 'options-basics',
        titleKey: 'academy.lessons.moneyness.title',
        summaryKey: 'academy.lessons.moneyness.summary',
        objectiveKeys: [
          'academy.lessons.moneyness.objective1',
          'academy.lessons.moneyness.objective2',
        ],
        tool: 'pricing',
        difficulty: 'foundation',
        prerequisiteLessonIds: ['options-premium-basics'],
        exercise: {
          id: 'exercise-moneyness',
          promptKey: 'academy.exercises.moneyness.prompt',
          expectedConcepts: ['moneyness', 'strike', 'breakeven'],
          sampleAnswerKey: 'academy.exercises.moneyness.sample',
        },
      }),
    ],
  },
  {
    id: 'greeks',
    titleKey: 'academy.curriculum.greeks.title',
    descriptionKey: 'academy.curriculum.greeks.description',
    lessons: [
      createLesson({
        id: 'delta-direction',
        moduleId: 'greeks',
        titleKey: 'academy.lessons.delta.title',
        summaryKey: 'academy.lessons.delta.summary',
        objectiveKeys: ['academy.lessons.delta.objective1', 'academy.lessons.delta.objective2'],
        tool: 'playbook',
        difficulty: 'core',
        exercise: {
          id: 'exercise-delta',
          promptKey: 'academy.exercises.delta.prompt',
          expectedConcepts: ['delta', 'direction', 'sensitivity'],
          sampleAnswerKey: 'academy.exercises.delta.sample',
        },
      }),
      createLesson({
        id: 'theta-time-decay',
        moduleId: 'greeks',
        titleKey: 'academy.lessons.theta.title',
        summaryKey: 'academy.lessons.theta.summary',
        objectiveKeys: ['academy.lessons.theta.objective1', 'academy.lessons.theta.objective2'],
        tool: 'pricing',
        difficulty: 'core',
        exercise: {
          id: 'exercise-theta',
          promptKey: 'academy.exercises.theta.prompt',
          expectedConcepts: ['theta', 'time decay', 'extrinsic'],
          sampleAnswerKey: 'academy.exercises.theta.sample',
        },
      }),
      createLesson({
        id: 'vega-volatility',
        moduleId: 'greeks',
        titleKey: 'academy.lessons.vega.title',
        summaryKey: 'academy.lessons.vega.summary',
        objectiveKeys: ['academy.lessons.vega.objective1', 'academy.lessons.vega.objective2'],
        tool: 'pricing',
        difficulty: 'core',
        exercise: {
          id: 'exercise-vega',
          promptKey: 'academy.exercises.vega.prompt',
          expectedConcepts: ['vega', 'implied volatility', 'extrinsic'],
          sampleAnswerKey: 'academy.exercises.vega.sample',
        },
      }),
    ],
  },
  {
    id: 'pricing-models',
    titleKey: 'academy.curriculum.pricing.title',
    descriptionKey: 'academy.curriculum.pricing.description',
    lessons: [
      createLesson({
        id: 'black-scholes-intuition',
        moduleId: 'pricing-models',
        titleKey: 'academy.lessons.blackScholes.title',
        summaryKey: 'academy.lessons.blackScholes.summary',
        objectiveKeys: ['academy.lessons.blackScholes.objective1', 'academy.lessons.blackScholes.objective2'],
        tool: 'pricing',
        difficulty: 'core',
        exercise: {
          id: 'exercise-black-scholes',
          promptKey: 'academy.exercises.blackScholes.prompt',
          expectedConcepts: ['stock price', 'strike', 'time', 'volatility'],
          sampleAnswerKey: 'academy.exercises.blackScholes.sample',
        },
      }),
    ],
  },
  {
    id: 'volatility-surface',
    titleKey: 'academy.curriculum.surface.title',
    descriptionKey: 'academy.curriculum.surface.description',
    lessons: [
      createLesson({
        id: 'surface-skew-term',
        moduleId: 'volatility-surface',
        titleKey: 'academy.lessons.surface.title',
        summaryKey: 'academy.lessons.surface.summary',
        objectiveKeys: ['academy.lessons.surface.objective1', 'academy.lessons.surface.objective2'],
        tool: 'surface',
        difficulty: 'advanced',
        exercise: {
          id: 'exercise-surface',
          promptKey: 'academy.exercises.surface.prompt',
          expectedConcepts: ['skew', 'term structure', 'moneyness'],
          sampleAnswerKey: 'academy.exercises.surface.sample',
        },
      }),
    ],
  },
  {
    id: 'strategy-lab',
    titleKey: 'academy.curriculum.strategy.title',
    descriptionKey: 'academy.curriculum.strategy.description',
    lessons: [
      createLesson({
        id: 'long-call-put',
        moduleId: 'strategy-lab',
        titleKey: 'academy.lessons.longOptions.title',
        summaryKey: 'academy.lessons.longOptions.summary',
        objectiveKeys: ['academy.lessons.longOptions.objective1', 'academy.lessons.longOptions.objective2'],
        tool: 'playbook',
        difficulty: 'core',
        exercise: {
          id: 'exercise-long-options',
          promptKey: 'academy.exercises.longOptions.prompt',
          expectedConcepts: ['defined risk', 'premium', 'direction'],
          sampleAnswerKey: 'academy.exercises.longOptions.sample',
        },
      }),
      createLesson({
        id: 'vertical-spread-risk',
        moduleId: 'strategy-lab',
        titleKey: 'academy.lessons.verticalSpread.title',
        summaryKey: 'academy.lessons.verticalSpread.summary',
        objectiveKeys: ['academy.lessons.verticalSpread.objective1', 'academy.lessons.verticalSpread.objective2'],
        tool: 'lab',
        difficulty: 'advanced',
        exercise: {
          id: 'exercise-vertical-spread',
          promptKey: 'academy.exercises.verticalSpread.prompt',
          expectedConcepts: ['spread', 'max profit', 'max loss', 'breakeven'],
          sampleAnswerKey: 'academy.exercises.verticalSpread.sample',
        },
      }),
    ],
  },
  {
    id: 'scenario-practice',
    titleKey: 'academy.curriculum.scenario.title',
    descriptionKey: 'academy.curriculum.scenario.description',
    lessons: [
      createLesson({
        id: 'scenario-cpi-reversal',
        moduleId: 'scenario-practice',
        titleKey: 'academy.lessons.cpi.title',
        summaryKey: 'academy.lessons.cpi.summary',
        objectiveKeys: ['academy.lessons.cpi.objective1', 'academy.lessons.cpi.objective2'],
        tool: 'game',
        difficulty: 'scenario',
        estimatedMinutes: 18,
        exercise: {
          id: 'exercise-cpi',
          promptKey: 'academy.exercises.cpi.prompt',
          expectedConcepts: ['timing', 'volatility', 'risk control'],
          sampleAnswerKey: 'academy.exercises.cpi.sample',
        },
      }),
    ],
  },
];

export const ACADEMY_CURRICULUM: AcademyCurriculum = { modules };

export const getAcademyLessons = (): AcademyLesson[] => (
  ACADEMY_CURRICULUM.modules.flatMap((module) => module.lessons)
);

export const getFirstAcademyLesson = (): AcademyLesson => getAcademyLessons()[0];

export const getAcademyLessonById = (lessonId: string): AcademyLesson | undefined => (
  getAcademyLessons().find((lesson) => lesson.id === lessonId)
);

export const getNextAcademyLesson = (lessonId: string): AcademyLesson | undefined => {
  const lessons = getAcademyLessons();
  const index = lessons.findIndex((lesson) => lesson.id === lessonId);
  return index >= 0 ? lessons[index + 1] : undefined;
};

export const getAcademyModuleByLessonId = (lessonId: string): AcademyModule | undefined => (
  ACADEMY_CURRICULUM.modules.find((module) => module.lessons.some((lesson) => lesson.id === lessonId))
);
