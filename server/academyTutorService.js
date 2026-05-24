import { callChatModelProvider as defaultCallChatModelProvider } from './modelProviderService.js';

const MAX_TEXT_LENGTH = 1800;
const MAX_OBJECT_DEPTH = 4;
const MAX_ARRAY_ITEMS = 12;
const FORBIDDEN_KEY_PATTERN = /stack|raw|secret|token|api[_-]?key|password|authorization|bearer|cookie|provider[_-]?response|response[_-]?body|body/i;

const LESSON_KEYWORDS = {
  'options-premium-basics': ['premium', 'intrinsic', 'extrinsic'],
  'moneyness-breakeven': ['moneyness', 'strike', 'breakeven'],
  'delta-direction': ['delta', 'direction', 'sensitivity'],
  'theta-time-decay': ['theta', 'time decay', 'extrinsic'],
  'vega-volatility': ['vega', 'implied volatility', 'volatility'],
  'black-scholes-intuition': ['stock price', 'strike', 'time', 'volatility'],
  'surface-skew-term': ['skew', 'term structure', 'moneyness'],
  'long-call-put': ['defined risk', 'premium', 'direction'],
  'vertical-spread-risk': ['spread', 'max profit', 'max loss', 'breakeven'],
  'scenario-cpi-reversal': ['timing', 'volatility', 'risk control'],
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

export function sanitizeAcademyTutorRequest(body = {}) {
  const source = isPlainObject(body) ? body : {};
  return {
    language: normalizeLanguage(source.language),
    lessonId: safeText(source.lessonId, 120),
    intent: ['explain', 'hint', 'grade', 'coach'].includes(source.intent) ? source.intent : 'grade',
    userAnswer: safeText(source.userAnswer || ''),
    academySnapshot: sanitizeValue(source.academySnapshot) || {},
    progressSummary: sanitizeValue(source.progressSummary) || {},
  };
}

const createEmptyFeedback = (language) => ({
  explanation: language === 'zh'
    ? '请先选择课程并提交答案，AI Tutor 会根据课程目标给出教学反馈。'
    : 'Choose a lesson and submit an answer. The AI Tutor will respond against the lesson objective.',
  hint: language === 'zh' ? '先用自己的话解释核心概念。' : 'Start by explaining the core concept in your own words.',
  score: 0,
  passed: false,
  misconceptions: [],
  nextAction: language === 'zh' ? '回到当前课程目标。' : 'Return to the current lesson objective.',
  safetyNotes: [
    language === 'zh'
      ? '仅供学习研究使用，不构成投资建议。'
      : 'For educational research only, not investment advice.',
  ],
});

const buildFallbackFeedback = (request) => {
  const keywords = LESSON_KEYWORDS[request.lessonId] || [];
  const lowerAnswer = request.userAnswer.toLowerCase();
  const matched = keywords.filter((keyword) => lowerAnswer.includes(keyword.toLowerCase()));
  const score = Math.max(45, Math.min(95, Math.round((matched.length / Math.max(keywords.length, 1)) * 100)));
  const passed = score >= 70;
  const missing = keywords.filter((keyword) => !matched.includes(keyword)).slice(0, 3);
  const zh = request.language === 'zh';

  return {
    explanation: zh
      ? `你的回答覆盖了 ${matched.length}/${keywords.length || 1} 个关键概念。重点看你是否能把概念、价格影响和风险边界连起来。`
      : `Your answer covered ${matched.length}/${keywords.length || 1} key concepts. The goal is to connect the concept, price impact, and risk boundary.`,
    hint: missing.length > 0
      ? (zh ? `补充这些关键词会更完整：${missing.join('、')}。` : `Add these ideas for a stronger answer: ${missing.join(', ')}.`)
      : (zh ? '答案已经覆盖核心概念，可以进入下一课。' : 'This covers the core concepts and is ready for the next lesson.'),
    score,
    passed,
    misconceptions: missing.map((keyword) => (zh ? `未解释 ${keyword}` : `Missing ${keyword}`)),
    nextAction: passed
      ? (zh ? '继续下一节，或用实验工具验证这个概念。' : 'Continue to the next lesson or verify the concept in the lab.')
      : (zh ? '回到实验区调整参数，再重新提交答案。' : 'Return to the lab, adjust the parameters, and submit again.'),
    safetyNotes: [
      zh ? '仅供学习研究使用，不构成投资建议。' : 'For educational research only, not investment advice.',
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

const normalizeFeedback = (value, fallback) => {
  if (!isPlainObject(value)) return fallback;
  const score = Number.isFinite(Number(value.score))
    ? Math.max(0, Math.min(100, Math.round(Number(value.score))))
    : fallback.score;
  const misconceptions = Array.isArray(value.misconceptions)
    ? value.misconceptions.map((item) => safeText(item, 120)).filter(Boolean).slice(0, 6)
    : fallback.misconceptions;
  const safetyNotes = Array.isArray(value.safetyNotes)
    ? value.safetyNotes.map((item) => safeText(item, 160)).filter(Boolean).slice(0, 4)
    : fallback.safetyNotes;

  return {
    explanation: safeText(value.explanation, 1200) || fallback.explanation,
    hint: safeText(value.hint, 500) || fallback.hint,
    score,
    passed: typeof value.passed === 'boolean' ? value.passed : score >= 70,
    misconceptions,
    nextAction: safeText(value.nextAction, 500) || fallback.nextAction,
    safetyNotes: safetyNotes.length > 0 ? safetyNotes : fallback.safetyNotes,
  };
};

const buildProviderPrompt = (request) => {
  const zh = request.language === 'zh';
  const fallback = buildFallbackFeedback(request);
  const responseShape = {
    explanation: fallback.explanation,
    hint: fallback.hint,
    score: fallback.score,
    passed: fallback.passed,
    misconceptions: fallback.misconceptions,
    nextAction: fallback.nextAction,
    safetyNotes: fallback.safetyNotes,
  };

  return [
    zh
      ? '你是 NUX Academy 的期权教学导师。只做教学反馈，不提供交易建议。'
      : 'You are the NUX Academy options tutor. Provide teaching feedback only, not trading advice.',
    zh
      ? '请只输出 JSON，不要输出 Markdown。字段必须是：explanation, hint, score, passed, misconceptions, nextAction, safetyNotes。'
      : 'Return JSON only, no Markdown. Required fields: explanation, hint, score, passed, misconceptions, nextAction, safetyNotes.',
    `Lesson ID: ${request.lessonId}`,
    `Intent: ${request.intent}`,
    `Expected concepts: ${(LESSON_KEYWORDS[request.lessonId] || []).join(', ')}`,
    `User answer: ${request.userAnswer || '(empty)'}`,
    `Academy snapshot: ${JSON.stringify(request.academySnapshot).slice(0, 1200)}`,
    `Progress summary: ${JSON.stringify(request.progressSummary).slice(0, 800)}`,
    `Example shape: ${JSON.stringify(responseShape)}`,
  ].join('\n\n');
};

export async function handleAcademyTutor(body = {}, deps = {}) {
  const request = sanitizeAcademyTutorRequest(body);
  if (!request.lessonId) {
    return {
      ok: false,
      feedback: createEmptyFeedback(request.language),
      modelRoute: {
        provider: 'none',
        role: 'academy_tutor',
        reason: 'missing_lesson_id',
        requiresApiKey: false,
      },
      warnings: ['missing_lesson_id'],
      error: 'missing_lesson_id',
    };
  }

  const fallbackFeedback = buildFallbackFeedback(request);
  const callChatModelProvider = deps.callChatModelProvider || defaultCallChatModelProvider;
  const providerResult = await callChatModelProvider({
    purpose: 'analysis',
    message: buildProviderPrompt(request),
    language: request.language,
    selectedTicker: undefined,
    clientContext: { lastIntent: 'academy_tutor', lastCommand: request.lessonId },
    preferredProvider: 'auto',
  }, deps.providerDeps || {});

  if (!providerResult.ok || providerResult.provider === 'none') {
    return {
      ok: true,
      feedback: fallbackFeedback,
      modelRoute: {
        provider: providerResult.provider || 'none',
        ...(providerResult.model ? { model: providerResult.model } : {}),
        role: 'academy_tutor',
        reason: providerResult.error || providerResult.warnings?.[0] || 'academy_tutor_fallback',
        requiresApiKey: providerResult.provider !== 'none',
      },
      warnings: Array.isArray(providerResult.warnings) ? providerResult.warnings : [],
    };
  }

  const parsed = extractJsonObject(providerResult.text);
  const feedback = normalizeFeedback(parsed, fallbackFeedback);

  return {
    ok: true,
    feedback,
    modelRoute: {
      provider: providerResult.provider,
      ...(providerResult.model ? { model: providerResult.model } : {}),
      role: 'academy_tutor',
      reason: 'server_model_provider',
      requiresApiKey: true,
    },
    warnings: Array.isArray(providerResult.warnings) ? providerResult.warnings : [],
  };
}
