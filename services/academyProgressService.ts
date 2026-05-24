import type { AcademyProgress } from './academyTypes';
import { getFirstAcademyLesson, getNextAcademyLesson } from './academyCurriculumService';

export const ACADEMY_PROGRESS_STORAGE_KEY = 'nux_academy_progress_v1';

const nowIso = () => new Date().toISOString();

const unique = <T,>(items: T[]): T[] => Array.from(new Set(items));

const isPlainObject = (value: unknown): value is Record<string, unknown> => (
  value !== null && typeof value === 'object' && !Array.isArray(value)
);

export const createDefaultAcademyProgress = (): AcademyProgress => ({
  version: 1,
  completedLessonIds: [],
  lessonAttempts: [],
  masteryByConcept: {},
  mistakePatterns: [],
  lastLessonId: getFirstAcademyLesson().id,
  updatedAt: nowIso(),
});

const normalizeProgress = (value: unknown): AcademyProgress => {
  const fallback = createDefaultAcademyProgress();
  if (!isPlainObject(value) || value.version !== 1) return fallback;

  const completedLessonIds = Array.isArray(value.completedLessonIds)
    ? value.completedLessonIds.filter((item): item is string => typeof item === 'string')
    : [];
  const lessonAttempts = Array.isArray(value.lessonAttempts)
    ? value.lessonAttempts.filter(isPlainObject).map((attempt) => ({
      lessonId: typeof attempt.lessonId === 'string' ? attempt.lessonId : fallback.lastLessonId,
      score: Number.isFinite(Number(attempt.score)) ? Math.max(0, Math.min(100, Number(attempt.score))) : 0,
      passed: Boolean(attempt.passed),
      misconceptions: Array.isArray(attempt.misconceptions)
        ? attempt.misconceptions.filter((item): item is string => typeof item === 'string').slice(0, 12)
        : [],
      attemptedAt: typeof attempt.attemptedAt === 'string' ? attempt.attemptedAt : nowIso(),
    }))
    : [];
  const masteryByConcept = isPlainObject(value.masteryByConcept)
    ? Object.fromEntries(Object.entries(value.masteryByConcept)
      .filter(([key, score]) => key && Number.isFinite(Number(score)))
      .map(([key, score]) => [key, Math.max(0, Math.min(100, Number(score)))]))
    : {};
  const mistakePatterns = Array.isArray(value.mistakePatterns)
    ? unique(value.mistakePatterns.filter((item): item is string => typeof item === 'string')).slice(0, 24)
    : [];

  return {
    version: 1,
    completedLessonIds: unique(completedLessonIds),
    lessonAttempts,
    masteryByConcept,
    mistakePatterns,
    lastLessonId: typeof value.lastLessonId === 'string' ? value.lastLessonId : fallback.lastLessonId,
    updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : nowIso(),
  };
};

const getBrowserStorage = (): Storage | undefined => (
  typeof window !== 'undefined' ? window.localStorage : undefined
);

export const loadAcademyProgress = (storage = getBrowserStorage()): AcademyProgress => {
  if (!storage) return createDefaultAcademyProgress();
  try {
    const raw = storage.getItem(ACADEMY_PROGRESS_STORAGE_KEY);
    if (!raw) return createDefaultAcademyProgress();
    return normalizeProgress(JSON.parse(raw));
  } catch {
    return createDefaultAcademyProgress();
  }
};

export const saveAcademyProgress = (
  progress: AcademyProgress,
  storage = getBrowserStorage(),
): AcademyProgress => {
  const normalized = normalizeProgress({ ...progress, updatedAt: nowIso() });
  if (storage) {
    storage.setItem(ACADEMY_PROGRESS_STORAGE_KEY, JSON.stringify(normalized));
  }
  return normalized;
};

export const resetAcademyProgress = (storage = getBrowserStorage()): AcademyProgress => {
  const progress = createDefaultAcademyProgress();
  if (storage) {
    storage.setItem(ACADEMY_PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  }
  return progress;
};

export const markAcademyLessonComplete = (
  progress: AcademyProgress,
  input: {
    lessonId: string;
    score: number;
    concepts: string[];
    misconceptions: string[];
  },
): AcademyProgress => {
  const score = Math.max(0, Math.min(100, Math.round(input.score)));
  const completedLessonIds = score >= 70
    ? unique([...progress.completedLessonIds, input.lessonId])
    : progress.completedLessonIds;
  const masteryByConcept = {
    ...progress.masteryByConcept,
    ...Object.fromEntries(input.concepts.map((concept) => [
      concept,
      Math.max(progress.masteryByConcept[concept] || 0, score),
    ])),
  };
  const nextLesson = getNextAcademyLesson(input.lessonId);

  return {
    ...progress,
    completedLessonIds,
    lessonAttempts: [
      ...progress.lessonAttempts,
      {
        lessonId: input.lessonId,
        score,
        passed: score >= 70,
        misconceptions: input.misconceptions,
        attemptedAt: nowIso(),
      },
    ],
    masteryByConcept,
    mistakePatterns: unique([...progress.mistakePatterns, ...input.misconceptions]).slice(-24),
    lastLessonId: nextLesson?.id || input.lessonId,
    updatedAt: nowIso(),
  };
};
