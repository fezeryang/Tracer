import { describe, expect, it } from 'vitest';
import { t } from '../../i18n';
import { ACADEMY_CURRICULUM } from '../academyCurriculumService';
import { getAcademyRemotionProps } from '../academyRemotionRegistry';

describe('academyRemotionRegistry', () => {
  it('creates JSON-serializable Remotion props for every lesson', () => {
    const lessons = ACADEMY_CURRICULUM.modules.flatMap((module) => module.lessons);

    for (const lesson of lessons) {
      const props = getAcademyRemotionProps('en', lesson, {
        lessonId: lesson.id,
        tool: lesson.tool,
        dataMode: 'simulation',
        selectedChartPoint: {
          label: 'DTE 7',
          price: 100,
        },
        recentEvents: [
          {
            id: 'event-remotion',
            lessonId: lesson.id,
            type: 'remotion_scene_viewed',
            source: 'remotion',
            summary: 'Viewed Remotion scene',
            timestamp: '2026-05-16T00:00:00.000Z',
          },
          {
            id: 'event-chart',
            lessonId: lesson.id,
            type: 'chart_clicked',
            source: 'chart',
            summary: 'Selected DTE 7 point',
            timestamp: '2026-05-16T00:01:00.000Z',
          },
        ],
        pricing: {
          stock: 100,
          strike: 105,
          dte: 30,
          volatility: 0.4,
          type: 'call',
        },
      });

      expect(props.compositionId).toBe(lesson.manifest.remotionCompositionId);
      expect(props.title).toBeTruthy();
      expect(props.concepts.length).toBeGreaterThan(0);
      expect(props.activeConcept).toBe(lesson.manifest.remotionScene.focusConcept);
      expect(props.latestEventSummary).toBe('Selected DTE 7 point');
      expect(props.selectedChartPointLabel).toBe('DTE 7');
      expect(props.interactionCount).toBe(2);
      expect(props.acceptanceCriteria).toEqual(
        lesson.manifest.acceptanceCriteria.map((criterion) => t('en', criterion.descriptionKey)),
      );
      expect(JSON.parse(JSON.stringify(props))).toEqual(props);
    }
  });
});
