import { beforeEach, describe, expect, it } from 'vitest';
import {
  ACADEMY_PROGRESS_STORAGE_KEY,
  createDefaultAcademyProgress,
  loadAcademyProgress,
  markAcademyLessonComplete,
  resetAcademyProgress,
  saveAcademyProgress,
} from '../academyProgressService';

const createStorage = () => {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
  };
};

describe('academyProgressService', () => {
  let storage: Storage;

  beforeEach(() => {
    storage = createStorage();
  });

  it('creates a safe default progress record', () => {
    const progress = createDefaultAcademyProgress();

    expect(progress.version).toBe(1);
    expect(progress.completedLessonIds).toEqual([]);
    expect(progress.masteryByConcept).toEqual({});
    expect(progress.lastLessonId).toBe('options-premium-basics');
  });

  it('loads default progress when storage is empty or corrupted', () => {
    expect(loadAcademyProgress(storage).lastLessonId).toBe('options-premium-basics');

    storage.setItem(ACADEMY_PROGRESS_STORAGE_KEY, '{broken');
    const recovered = loadAcademyProgress(storage);

    expect(recovered.completedLessonIds).toEqual([]);
    expect(recovered.mistakePatterns).toEqual([]);
  });

  it('saves and marks a lesson complete without duplicate completions', () => {
    const progress = markAcademyLessonComplete(
      createDefaultAcademyProgress(),
      {
        lessonId: 'delta-direction',
        score: 86,
        concepts: ['delta', 'direction'],
        misconceptions: ['theta confusion'],
      },
    );

    const duplicate = markAcademyLessonComplete(progress, {
      lessonId: 'delta-direction',
      score: 92,
      concepts: ['delta'],
      misconceptions: [],
    });

    expect(duplicate.completedLessonIds).toEqual(['delta-direction']);
    expect(duplicate.lessonAttempts).toHaveLength(2);
    expect(duplicate.masteryByConcept.delta).toBe(92);
    expect(duplicate.mistakePatterns).toContain('theta confusion');

    saveAcademyProgress(duplicate, storage);
    expect(loadAcademyProgress(storage).lessonAttempts).toHaveLength(2);
  });

  it('records low-score attempts without completing the lesson', () => {
    const progress = markAcademyLessonComplete(createDefaultAcademyProgress(), {
      lessonId: 'theta-time-decay',
      score: 52,
      concepts: ['theta', 'time decay'],
      misconceptions: ['missed extrinsic value'],
    });

    expect(progress.completedLessonIds).toEqual([]);
    expect(progress.lessonAttempts).toHaveLength(1);
    expect(progress.lessonAttempts[0].passed).toBe(false);
    expect(progress.mistakePatterns).toContain('missed extrinsic value');
  });

  it('resets stored progress', () => {
    saveAcademyProgress(markAcademyLessonComplete(createDefaultAcademyProgress(), {
      lessonId: 'vega-volatility',
      score: 90,
      concepts: ['vega'],
      misconceptions: [],
    }), storage);

    const reset = resetAcademyProgress(storage);

    expect(reset.completedLessonIds).toEqual([]);
    expect(storage.getItem(ACADEMY_PROGRESS_STORAGE_KEY)).toContain('"version":1');
  });
});
