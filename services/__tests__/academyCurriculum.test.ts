import { describe, expect, it } from 'vitest';
import { t } from '../../i18n';
import {
  ACADEMY_CURRICULUM,
  getAcademyLessonById,
  getFirstAcademyLesson,
  getNextAcademyLesson,
} from '../academyCurriculumService';

describe('academyCurriculumService', () => {
  it('defines a complete options learning path with exercises', () => {
    expect(ACADEMY_CURRICULUM.modules.length).toBeGreaterThanOrEqual(6);

    const lessons = ACADEMY_CURRICULUM.modules.flatMap((module) => module.lessons);
    expect(lessons.length).toBeGreaterThanOrEqual(8);
    expect(new Set(lessons.map((lesson) => lesson.id)).size).toBe(lessons.length);

    for (const module of ACADEMY_CURRICULUM.modules) {
      expect(module.titleKey).toMatch(/^academy\./);
      expect(module.lessons.length).toBeGreaterThan(0);
    }

    for (const lesson of lessons) {
      expect(lesson.titleKey).toMatch(/^academy\./);
      expect(lesson.objectiveKeys.length).toBeGreaterThan(0);
      expect(lesson.exercise.promptKey).toMatch(/^academy\./);
      expect(lesson.exercise.expectedConcepts.length).toBeGreaterThan(0);
      expect(lesson.passingScore).toBeGreaterThanOrEqual(60);
      expect(lesson.passingScore).toBeLessThanOrEqual(100);
      expect(lesson.manifest.concepts.length).toBeGreaterThan(0);
      expect(lesson.manifest.interactiveBlocks.length).toBeGreaterThan(0);
      expect(lesson.manifest.dataPolicy.mode).toMatch(/^(real_first|simulation|historical)$/);
      expect(lesson.manifest.agent.objectives.length).toBeGreaterThan(0);
      expect(lesson.manifest.agent.observe.length).toBeGreaterThan(0);
      expect(lesson.manifest.demoActions.length).toBeGreaterThan(0);
      expect(lesson.manifest.assessmentRubric.length).toBeGreaterThan(0);
      expect(lesson.manifest.remotionCompositionId).toMatch(/^academy-/);
      expect(lesson.manifest.remotionScene.id).toBe(`${lesson.id}-scene`);
      expect(lesson.manifest.remotionScene.focusConcept).toBe(lesson.manifest.concepts[0]);
      expect(lesson.manifest.remotionScene.eventType).toBe('remotion_scene_viewed');
      expect(lesson.manifest.acceptanceCriteria.length).toBeGreaterThanOrEqual(4);
      expect(lesson.manifest.taskKey).toBe(`academy.lessonModules.${lesson.id}.task`);
      expect(t('zh', lesson.manifest.taskKey)).not.toBe(lesson.manifest.taskKey);
      expect(t('en', lesson.manifest.taskKey)).not.toBe(lesson.manifest.taskKey);
      expect(lesson.manifest.interactionChecklistKeys.length).toBeGreaterThanOrEqual(2);
      expect(lesson.manifest.agentFocusKey).toBe(`academy.lessonModules.${lesson.id}.agentFocus`);
      expect(t('zh', lesson.manifest.agentFocusKey)).not.toBe(lesson.manifest.agentFocusKey);
      expect(t('en', lesson.manifest.agentFocusKey)).not.toBe(lesson.manifest.agentFocusKey);

      const requiredEventTypes = new Set(lesson.manifest.acceptanceCriteria.flatMap((criterion) => criterion.eventTypes));
      expect(requiredEventTypes.has('remotion_scene_viewed')).toBe(true);
      expect(requiredEventTypes.has('agent_guidance_requested')).toBe(true);
      expect(requiredEventTypes.has('answer_submitted')).toBe(true);
      expect(lesson.manifest.agent.observe).toEqual(expect.arrayContaining(Array.from(requiredEventTypes)));
    }
  });

  it('returns first and next lesson deterministically', () => {
    const first = getFirstAcademyLesson();
    expect(first?.id).toBe('options-premium-basics');

    const next = getNextAcademyLesson(first.id);
    expect(next?.id).toBe('moneyness-breakeven');
    if (!next) throw new Error('Expected a second Academy lesson');

    expect(getAcademyLessonById(next.id)).toEqual(next);
    expect(getNextAcademyLesson('scenario-cpi-reversal')).toBeUndefined();
  });

  it('resolves curriculum and exercise copy in both languages', () => {
    for (const module of ACADEMY_CURRICULUM.modules) {
      expect(t('zh', module.titleKey)).not.toBe(module.titleKey);
      expect(t('en', module.titleKey)).not.toBe(module.titleKey);
      expect(t('zh', module.descriptionKey)).not.toBe(module.descriptionKey);
      expect(t('en', module.descriptionKey)).not.toBe(module.descriptionKey);

      for (const lesson of module.lessons) {
        expect(t('zh', lesson.titleKey)).not.toBe(lesson.titleKey);
        expect(t('en', lesson.titleKey)).not.toBe(lesson.titleKey);
        expect(t('zh', lesson.summaryKey)).not.toBe(lesson.summaryKey);
        expect(t('en', lesson.summaryKey)).not.toBe(lesson.summaryKey);
        expect(t('zh', lesson.exercise.promptKey)).not.toBe(lesson.exercise.promptKey);
        expect(t('en', lesson.exercise.promptKey)).not.toBe(lesson.exercise.promptKey);
        expect(t('zh', lesson.exercise.sampleAnswerKey)).not.toBe(lesson.exercise.sampleAnswerKey);
        expect(t('en', lesson.exercise.sampleAnswerKey)).not.toBe(lesson.exercise.sampleAnswerKey);

        for (const key of lesson.objectiveKeys) {
          expect(t('zh', key)).not.toBe(key);
          expect(t('en', key)).not.toBe(key);
        }

        for (const key of lesson.manifest.interactionChecklistKeys) {
          expect(t('zh', key)).not.toBe(key);
          expect(t('en', key)).not.toBe(key);
        }

        for (const criterion of lesson.manifest.acceptanceCriteria) {
          expect(t('zh', criterion.descriptionKey)).not.toBe(criterion.descriptionKey);
          expect(t('en', criterion.descriptionKey)).not.toBe(criterion.descriptionKey);
        }

        expect(t('zh', lesson.manifest.remotionScene.titleKey)).not.toBe(lesson.manifest.remotionScene.titleKey);
        expect(t('en', lesson.manifest.remotionScene.titleKey)).not.toBe(lesson.manifest.remotionScene.titleKey);
      }
    }
  });
});
