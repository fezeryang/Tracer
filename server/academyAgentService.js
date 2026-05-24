import { callChatModelProvider as defaultCallChatModelProvider } from './modelProviderService.js';

const MAX_TEXT_LENGTH = 1800;
const MAX_OBJECT_DEPTH = 4;
const MAX_ARRAY_ITEMS = 20;
const FORBIDDEN_KEY_PATTERN = /stack|raw|secret|token|api[_-]?key|password|authorization|bearer|cookie|provider[_-]?response|response[_-]?body|body/i;

const ALLOWED_DEMO_ACTIONS = new Set([
  'set_pricing_params',
  'select_option_type',
  'highlight_chart_region',
  'add_strategy_leg',
  'set_game_speed',
  'open_lesson',
]);

const LESSON_AGENT_RULES = {
  'options-premium-basics': {
    concepts: ['premium', 'intrinsic', 'extrinsic'],
    nextMove: 'Have the learner identify which part of the premium is intrinsic and which part is extrinsic.',
    demoAction: { kind: 'highlight_chart_region', label: 'Highlight premium components', rationale: 'Focus attention on intrinsic versus extrinsic value.', payload: { region: 'premium-components' } },
  },
  'moneyness-breakeven': {
    concepts: ['moneyness', 'strike', 'breakeven'],
    nextMove: 'Ask the learner to move spot across strike and then explain the breakeven.',
    demoAction: { kind: 'set_pricing_params', label: 'Move spot above strike', rationale: 'Show the transition from OTM to ITM.', payload: { stock: 108, strike: 100 } },
  },
  'delta-direction': {
    concepts: ['delta', 'direction', 'sensitivity'],
    nextMove: 'Ask the learner to compare how a high-Delta contract reacts versus a low-Delta contract.',
    demoAction: { kind: 'set_pricing_params', label: 'Show higher Delta setup', rationale: 'Move the option closer to in-the-money to show stronger direction exposure.', payload: { stock: 110, strike: 100 } },
  },
  'theta-time-decay': {
    concepts: ['theta', 'time decay', 'extrinsic'],
    nextMove: 'Theta is best learned by comparing the same option with long DTE and short DTE; ask the learner to explain which extrinsic value disappeared.',
    demoAction: { kind: 'set_pricing_params', label: 'Reduce DTE to 7', rationale: 'Show accelerated time decay on remaining extrinsic value.', payload: { dte: 7 } },
  },
  'vega-volatility': {
    concepts: ['vega', 'implied volatility', 'extrinsic'],
    nextMove: 'Ask the learner to compare the same contract at low IV and high IV before discussing Vega.',
    demoAction: { kind: 'set_pricing_params', label: 'Raise implied volatility', rationale: 'Show how Vega lifts extrinsic value when IV rises.', payload: { volatility: 0.65 } },
  },
  'black-scholes-intuition': {
    concepts: ['stock price', 'strike', 'time', 'volatility'],
    nextMove: 'Change one Black-Scholes input at a time and ask which component drove the option value.',
    demoAction: { kind: 'set_pricing_params', label: 'Isolate volatility', rationale: 'Keep price and strike stable while changing volatility.', payload: { volatility: 0.55 } },
  },
  'surface-skew-term': {
    concepts: ['skew', 'term structure', 'moneyness'],
    nextMove: 'Have the learner scan one strike slice and one expiration slice before describing skew.',
    demoAction: { kind: 'highlight_chart_region', label: 'Highlight skew-term cross section', rationale: 'Show how moneyness and expiry jointly shape the surface.', payload: { region: 'skew-term-cross-section' } },
  },
  'long-call-put': {
    concepts: ['defined risk', 'premium', 'direction'],
    nextMove: 'Ask the learner to identify maximum loss first, then directional win condition.',
    demoAction: { kind: 'highlight_chart_region', label: 'Highlight defined risk', rationale: 'Point to premium paid as the maximum loss for long options.', payload: { region: 'max-loss' } },
  },
  'vertical-spread-risk': {
    concepts: ['spread', 'max profit', 'max loss', 'breakeven'],
    nextMove: 'Ask the learner to compare the naked long option to the vertical spread after adding the short leg.',
    demoAction: { kind: 'add_strategy_leg', label: 'Add short call leg', rationale: 'Show how the second leg caps both risk and reward.', payload: { type: 'call', action: 'sell', strikeOffset: 10 } },
  },
  'scenario-cpi-reversal': {
    concepts: ['timing', 'volatility', 'risk control'],
    nextMove: 'Replay the event slowly and ask the learner to separate price direction from volatility collapse.',
    demoAction: { kind: 'set_game_speed', label: 'Slow replay around event', rationale: 'Give the learner time to inspect price, news, and volatility together.', payload: { speed: 0.5 } },
  },
};

const safeText = (value, maxLength = MAX_TEXT_LENGTH) => {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
};

const normalizeLanguage = (value) => (value === 'zh' ? 'zh' : 'en');

const isPlainObject = (value) => (
  value !== null && typeof value === 'object' && !Array.isArray(value)
);

const sanitizeValue = (value, depth = MAX_OBJECT_DEPTH) => {
  if (typeof value === 'string') return safeText(value, 500);
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value === 'boolean' || value === null) return value;
  if (depth <= 0) return undefined;

  if (Array.isArray(value)) {
    const items = value
      .slice(0, MAX_ARRAY_ITEMS)
      .map((item) => sanitizeValue(item, depth - 1))
      .filter((item) => item !== undefined);
    return items.length > 0 ? items : undefined;
  }

  if (isPlainObject(value)) {
    const entries = Object.entries(value)
      .filter(([key]) => !FORBIDDEN_KEY_PATTERN.test(key))
      .map(([key, item]) => [
        safeText(key, 80),
        sanitizeValue(item, depth - 1),
      ])
      .filter(([key, item]) => key && item !== undefined);
    return entries.length > 0 ? Object.fromEntries(entries) : undefined;
  }

  return undefined;
};

const normalizeIntent = (value) => (
  ['observe', 'hint', 'demo', 'debrief'].includes(value) ? value : 'observe'
);

export function sanitizeAcademyAgentRequest(body = {}) {
  const source = isPlainObject(body) ? body : {};
  const recentEvents = Array.isArray(source.recentEvents)
    ? source.recentEvents
      .slice(-20)
      .map((event) => sanitizeValue(event))
      .filter((event) => event !== undefined)
    : [];

  return {
    language: normalizeLanguage(source.language),
    lessonId: safeText(source.lessonId, 120),
    intent: normalizeIntent(source.intent),
    lessonManifest: sanitizeValue(source.lessonManifest) || {},
    runtimeSnapshot: sanitizeValue(source.runtimeSnapshot) || {},
    recentEvents,
    progressSummary: sanitizeValue(source.progressSummary) || {},
  };
}

const createEmptyGuidance = (language) => ({
  observations: [],
  diagnosis: language === 'zh'
    ? '请先选择课程并进行一次交互操作，教学 Agent 会根据当前状态给出过程指导。'
    : 'Choose a lesson and make an interaction. The teaching Agent will guide from the current state.',
  nextTeachingMove: language === 'zh' ? '回到当前课程目标。' : 'Return to the current lesson objective.',
  safetyNotes: [
    language === 'zh'
      ? '仅供学习研究使用，不构成投资建议或交易指令。'
      : 'For educational research only, not investment advice or trading instructions.',
  ],
});

const localize = (language, english, chinese) => (language === 'zh' ? chinese : english);

const firstAllowedDemoAction = (value) => {
  if (!Array.isArray(value)) return undefined;
  for (const item of value) {
    if (!isPlainObject(item)) continue;
    const kind = safeText(item.kind, 80);
    if (!ALLOWED_DEMO_ACTIONS.has(kind)) continue;
    const payload = sanitizeValue(item.payload);
    return {
      kind,
      label: safeText(item.label, 120) || 'Show teaching demo',
      rationale: safeText(item.rationale, 240) || 'Demonstrate the current lesson concept.',
      ...(isPlainObject(payload) ? { payload } : {}),
    };
  }
  return undefined;
};

const stringArray = (value, limit = 8) => (
  Array.isArray(value)
    ? value.map((item) => safeText(item, 140)).filter(Boolean).slice(0, limit)
    : []
);

const eventTypesFromEvents = (events) => new Set(
  Array.isArray(events)
    ? events
      .map((event) => (isPlainObject(event) ? safeText(event.type, 80) : ''))
      .filter(Boolean)
    : [],
);

const missingAcceptanceCriteria = (manifest, observedEventTypes) => {
  const criteria = Array.isArray(manifest?.acceptanceCriteria) ? manifest.acceptanceCriteria : [];
  return criteria.filter((criterion) => {
    if (!isPlainObject(criterion) || criterion.required === false) return false;
    const eventTypes = stringArray(criterion.eventTypes, 5);
    return eventTypes.length > 0 && !eventTypes.some((type) => observedEventTypes.has(type));
  });
};

const rulesFromManifest = (manifest, request) => {
  if (!isPlainObject(manifest)) return undefined;
  const concepts = stringArray(manifest.concepts);
  const agent = isPlainObject(manifest.agent) ? manifest.agent : {};
  const objectives = stringArray(agent.objectives, 4);
  const demoAction = firstAllowedDemoAction(manifest.demoActions);
  const runtimeEvents = isPlainObject(request.runtimeSnapshot) && Array.isArray(request.runtimeSnapshot.recentEvents)
    ? request.runtimeSnapshot.recentEvents
    : [];
  const observedEventTypes = eventTypesFromEvents([...request.recentEvents, ...runtimeEvents]);
  const missingCriteria = missingAcceptanceCriteria(manifest, observedEventTypes);

  if (concepts.length === 0 && objectives.length === 0 && !demoAction && missingCriteria.length === 0) {
    return undefined;
  }

  return {
    concepts,
    nextMove: objectives.length > 0
      ? `Ask the learner to demonstrate: ${objectives[0]}`
      : 'Ask the learner to connect the current interaction to the lesson objective.',
    demoAction,
    missingCriteria,
  };
};

const buildFallbackGuidance = (request) => {
  const zh = request.language === 'zh';
  const manifestRules = rulesFromManifest(request.lessonManifest, request);
  const rules = manifestRules || LESSON_AGENT_RULES[request.lessonId] || {
    concepts: [],
    nextMove: 'Ask the learner to connect the current interaction to the lesson objective.',
    demoAction: { kind: 'highlight_chart_region', label: 'Highlight current lesson focus', rationale: 'Focus attention on the current concept.', payload: { lessonId: request.lessonId } },
    missingCriteria: [],
  };
  const dataMode = isPlainObject(request.runtimeSnapshot)
    ? safeText(request.runtimeSnapshot.dataMode, 40)
    : '';
  const lastEvent = request.recentEvents.length > 0
    ? request.recentEvents[request.recentEvents.length - 1]
    : undefined;
  const lastSummary = isPlainObject(lastEvent) ? safeText(lastEvent.summary, 180) : '';

  return {
    observations: [
      localize(
        request.language,
        `Current lesson focus: ${rules.concepts.join(', ') || request.lessonId}.`,
        `当前课程重点：${rules.concepts.join('、') || request.lessonId}。`,
      ),
      ...(dataMode ? [localize(
        request.language,
        `Current data mode is ${dataMode}; treat it as teaching context rather than a trade signal.`,
        `当前数据模式是 ${dataMode}；应作为教学上下文而不是交易信号。`,
      )] : []),
      ...(lastSummary ? [localize(
        request.language,
        `Most recent learner action: ${lastSummary}.`,
        `最近一次学习者操作：${lastSummary}。`,
      )] : []),
      ...((rules.missingCriteria || []).map((criterion) => localize(
        request.language,
        `Missing required interaction: ${safeText(criterion.descriptionKey, 160) || safeText(criterion.id, 120)}.`,
        `仍缺少必要学习事件：${safeText(criterion.descriptionKey, 160) || safeText(criterion.id, 120)}。`,
      ))),
    ],
    diagnosis: localize(
      request.language,
      'The learner needs guidance that connects their latest interaction to the lesson concept and risk boundary.',
      '学习者需要把最近的操作、课程概念和风险边界连接起来。',
    ),
    nextTeachingMove: localize(
      request.language,
      rules.nextMove,
      `围绕 ${rules.concepts.join('、') || '当前知识点'} 继续操作，并要求学习者解释参数变化带来的影响。`,
    ),
    ...(rules.demoAction ? { demoAction: rules.demoAction } : {}),
    safetyNotes: [
      localize(
        request.language,
        'For educational use only. Do not treat this as investment advice or a trading instruction.',
        '仅供学习研究使用，不构成投资建议或交易指令。',
      ),
    ],
  };
};

const extractJsonObject = (text) => {
  const clean = safeText(text, 6000);
  if (!clean) return undefined;
  try {
    return JSON.parse(clean);
  } catch {
    const start = clean.indexOf('{');
    const end = clean.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(clean.slice(start, end + 1));
      } catch {
        return undefined;
      }
    }
    return undefined;
  }
};

const normalizeStringArray = (value, fallback, maxItems = 6, maxLength = 220) => {
  if (!Array.isArray(value)) return fallback;
  const items = value
    .map((item) => safeText(item, maxLength))
    .filter(Boolean)
    .slice(0, maxItems);
  return items.length > 0 ? items : fallback;
};

const normalizeDemoAction = (value) => {
  if (!isPlainObject(value)) return { action: undefined, warning: undefined };
  const kind = safeText(value.kind, 80);
  if (!ALLOWED_DEMO_ACTIONS.has(kind)) {
    return { action: undefined, warning: 'unsafe_demo_action_removed' };
  }

  const payload = sanitizeValue(value.payload);
  return {
    action: {
      kind,
      label: safeText(value.label, 120) || 'Show teaching demo',
      rationale: safeText(value.rationale, 240) || 'Demonstrate the current lesson concept.',
      ...(isPlainObject(payload) ? { payload } : {}),
    },
    warning: undefined,
  };
};

const normalizeGuidance = (value, fallback) => {
  if (!isPlainObject(value)) return { guidance: fallback, warnings: [] };
  const { action, warning } = normalizeDemoAction(value.demoAction);

  return {
    guidance: {
      observations: normalizeStringArray(value.observations, fallback.observations),
      diagnosis: safeText(value.diagnosis, 700) || fallback.diagnosis,
      nextTeachingMove: safeText(value.nextTeachingMove, 700) || fallback.nextTeachingMove,
      ...(action ? { demoAction: action } : {}),
      safetyNotes: normalizeStringArray(value.safetyNotes, fallback.safetyNotes, 4, 200),
    },
    warnings: warning ? [warning] : [],
  };
};

const buildProviderPrompt = (request) => {
  const zh = request.language === 'zh';
  const fallback = buildFallbackGuidance(request);
  const responseShape = {
    observations: fallback.observations,
    diagnosis: fallback.diagnosis,
    nextTeachingMove: fallback.nextTeachingMove,
    demoAction: fallback.demoAction,
    safetyNotes: fallback.safetyNotes,
  };

  return [
    zh
      ? '你是 NUX Academy 的嵌入式期权教学 Agent。你观察学习者操作并指导学习，不提供交易建议。'
      : 'You are the embedded NUX Academy options teaching Agent. Observe learner actions and teach; do not provide trading advice.',
    zh
      ? '请只输出 JSON，不要输出 Markdown。字段必须是：observations, diagnosis, nextTeachingMove, demoAction, safetyNotes。'
      : 'Return JSON only, no Markdown. Required fields: observations, diagnosis, nextTeachingMove, demoAction, safetyNotes.',
    `Allowed demoAction.kind values: ${Array.from(ALLOWED_DEMO_ACTIONS).join(', ')}`,
    `Lesson ID: ${request.lessonId}`,
    `Intent: ${request.intent}`,
    `Runtime snapshot: ${JSON.stringify(request.runtimeSnapshot).slice(0, 1600)}`,
    `Recent events: ${JSON.stringify(request.recentEvents).slice(0, 1200)}`,
    `Lesson manifest: ${JSON.stringify(request.lessonManifest).slice(0, 1600)}`,
    `Progress summary: ${JSON.stringify(request.progressSummary).slice(0, 800)}`,
    `Example shape: ${JSON.stringify(responseShape)}`,
  ].join('\n\n');
};

export async function handleAcademyAgent(body = {}, deps = {}) {
  const request = sanitizeAcademyAgentRequest(body);
  if (!request.lessonId) {
    return {
      ok: false,
      guidance: createEmptyGuidance(request.language),
      modelRoute: {
        provider: 'none',
        role: 'academy_agent',
        reason: 'missing_lesson_id',
        requiresApiKey: false,
      },
      warnings: ['missing_lesson_id'],
      error: 'missing_lesson_id',
    };
  }

  const fallbackGuidance = buildFallbackGuidance(request);
  const callChatModelProvider = deps.callChatModelProvider || defaultCallChatModelProvider;
  const providerResult = await callChatModelProvider({
    purpose: 'analysis',
    message: buildProviderPrompt(request),
    language: request.language,
    selectedTicker: undefined,
    clientContext: { lastIntent: 'academy_agent', lastCommand: request.lessonId },
    preferredProvider: 'auto',
  }, deps.providerDeps || {});

  if (!providerResult.ok || providerResult.provider === 'none') {
    return {
      ok: true,
      guidance: fallbackGuidance,
      modelRoute: {
        provider: providerResult.provider || 'none',
        ...(providerResult.model ? { model: providerResult.model } : {}),
        role: 'academy_agent',
        reason: providerResult.error || providerResult.warnings?.[0] || 'academy_agent_fallback',
        requiresApiKey: providerResult.provider !== 'none',
      },
      warnings: Array.isArray(providerResult.warnings) ? providerResult.warnings : [],
    };
  }

  const parsed = extractJsonObject(providerResult.text);
  const normalized = normalizeGuidance(parsed, fallbackGuidance);

  return {
    ok: true,
    guidance: normalized.guidance,
    modelRoute: {
      provider: providerResult.provider,
      ...(providerResult.model ? { model: providerResult.model } : {}),
      role: 'academy_agent',
      reason: 'server_model_provider',
      requiresApiKey: true,
    },
    warnings: [
      ...(Array.isArray(providerResult.warnings) ? providerResult.warnings : []),
      ...normalized.warnings,
    ],
  };
}
