import type {
  AcademyDataMode,
  AcademyInteractionEvent,
  AcademyInteractionEventInput,
  AcademyInteractionSource,
  AcademyInteractionEventType,
  AcademyRuntimeSnapshot,
  AcademyToolKind,
} from './academyTypes';

const MAX_TEXT_LENGTH = 500;
const MAX_OBJECT_DEPTH = 4;
const MAX_ARRAY_ITEMS = 20;
const DEFAULT_EVENT_LIMIT = 20;
const FORBIDDEN_KEY_PATTERN = /stack|raw|secret|token|api[_-]?key|password|authorization|bearer|cookie|provider[_-]?response|response[_-]?body|body/i;

const EVENT_TYPES = new Set<AcademyInteractionEventType>([
  'lesson_opened',
  'slider_changed',
  'chart_hovered',
  'chart_clicked',
  'contract_loaded',
  'strategy_leg_added',
  'strategy_leg_updated',
  'strategy_leg_removed',
  'trade_opened',
  'trade_closed',
  'answer_submitted',
  'agent_guidance_requested',
  'agent_demo_applied',
  'remotion_scene_viewed',
]);

const DATA_MODES = new Set<AcademyDataMode>(['real', 'fallback', 'simulation']);

const safeText = (value: unknown, maxLength = MAX_TEXT_LENGTH): string => {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
};

const isPlainObject = (value: unknown): value is Record<string, unknown> => (
  value !== null && typeof value === 'object' && !Array.isArray(value)
);

const sanitizeValue = (value: unknown, depth = MAX_OBJECT_DEPTH): unknown => {
  if (typeof value === 'string') return safeText(value);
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
      .map(([key, item]) => [safeText(key, 80), sanitizeValue(item, depth - 1)] as const)
      .filter(([key, item]) => key && item !== undefined);
    return entries.length > 0 ? Object.fromEntries(entries) : undefined;
  }

  return undefined;
};

const normalizeEventType = (value: unknown): AcademyInteractionEventType => (
  typeof value === 'string' && EVENT_TYPES.has(value as AcademyInteractionEventType)
    ? value as AcademyInteractionEventType
    : 'lesson_opened'
);

const normalizeDataMode = (value: unknown): AcademyDataMode => (
  typeof value === 'string' && DATA_MODES.has(value as AcademyDataMode)
    ? value as AcademyDataMode
    : 'simulation'
);

const normalizeSource = (value: unknown): AcademyInteractionSource => {
  const allowedSources = new Set<AcademyInteractionSource>([
    'playbook',
    'pricing',
    'surface',
    'lab',
    'game',
    'workspace',
    'chart',
    'agent',
    'exercise',
    'remotion',
  ]);
  return typeof value === 'string' && allowedSources.has(value as AcademyInteractionSource)
    ? value as AcademyInteractionSource
    : 'workspace';
};

export const trimAcademyInteractionEvents = (
  events: AcademyInteractionEvent[],
  limit = DEFAULT_EVENT_LIMIT,
): AcademyInteractionEvent[] => events.slice(Math.max(0, events.length - limit));

export const createAcademyInteractionEvent = (input: AcademyInteractionEventInput & {
  lessonId: string;
}): AcademyInteractionEvent => {
  const timestamp = input.timestamp || new Date().toISOString();
  const id = input.id || `academy-event-${timestamp}-${Math.random().toString(36).slice(2, 8)}`;
  const metadata = sanitizeValue(input.metadata);

  return {
    id: safeText(id, 120) || `academy-event-${Date.now()}`,
    lessonId: safeText(input.lessonId, 120),
    type: normalizeEventType(input.type),
    source: input.source,
    summary: safeText(input.summary, 240),
    timestamp,
    ...(isPlainObject(metadata) ? { metadata } : {}),
  };
};

export const sanitizeAcademyInteractionEvent = (value: unknown): AcademyInteractionEvent | undefined => {
  if (!isPlainObject(value)) return undefined;
  const lessonId = safeText(value.lessonId, 120);
  const summary = safeText(value.summary, 240);
  if (!lessonId || !summary) return undefined;

  return createAcademyInteractionEvent({
    id: safeText(value.id, 120),
    lessonId,
    type: normalizeEventType(value.type),
    source: normalizeSource(value.source),
    summary,
    timestamp: safeText(value.timestamp, 80) || undefined,
    metadata: isPlainObject(value.metadata) ? value.metadata : undefined,
  });
};

const extractChartPointFromMetadata = (metadata: unknown): Record<string, unknown> | undefined => {
  if (!isPlainObject(metadata)) return undefined;
  const point = isPlainObject(metadata.point)
    ? metadata.point
    : {
      ...(typeof metadata.label === 'string' ? { label: metadata.label } : {}),
      ...(Number.isFinite(Number(metadata.price)) ? { price: Number(metadata.price) } : {}),
      ...(Number.isFinite(Number(metadata.profit)) ? { profit: Number(metadata.profit) } : {}),
      ...(Number.isFinite(Number(metadata.currentProfit)) ? { currentProfit: Number(metadata.currentProfit) } : {}),
      ...(typeof metadata.dataModeLabel === 'string' ? { dataModeLabel: metadata.dataModeLabel } : {}),
    };
  const sanitized = sanitizeValue(point);
  return isPlainObject(sanitized) && Object.keys(sanitized).length > 0 ? sanitized : undefined;
};

const deriveSelectedChartPoint = (events: AcademyInteractionEvent[]): Record<string, unknown> | undefined => {
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const event = events[index];
    if (event.type === 'chart_clicked' || event.type === 'chart_hovered') {
      const point = extractChartPointFromMetadata(event.metadata);
      if (point) return point;
    }
  }
  return undefined;
};

export const sanitizeAcademyRuntimeSnapshot = (value: unknown): AcademyRuntimeSnapshot => {
  const source = isPlainObject(value) ? value : {};
  const recentEvents = Array.isArray(source.recentEvents)
    ? trimAcademyInteractionEvents(
      source.recentEvents
        .map(sanitizeAcademyInteractionEvent)
        .filter((event): event is AcademyInteractionEvent => Boolean(event)),
    )
    : [];
  const selectedChartPoint = sanitizeValue(source.selectedChartPoint) || deriveSelectedChartPoint(recentEvents);

  return {
    ...(sanitizeValue(source) as Record<string, unknown>),
    lessonId: safeText(source.lessonId, 120),
    tool: safeText(source.tool, 40) as AcademyToolKind,
    dataMode: normalizeDataMode(source.dataMode),
    activeInteractiveBlockId: safeText(source.activeInteractiveBlockId, 120) || undefined,
    ...(isPlainObject(selectedChartPoint) ? { selectedChartPoint } : {}),
    recentEvents,
  } as AcademyRuntimeSnapshot;
};
