import { describe, expect, it } from 'vitest';
import { ACADEMY_CURRICULUM } from '../academyCurriculumService';
import { getAcademyRemotionProps, type AcademyLessonCompositionProps } from '../academyRemotionRegistry';
import type {
  AcademyAcceptanceCriterion,
  AcademyAgentRequest,
  AcademyInteractionEvent,
  AcademyLessonManifest,
  AcademyRuntimeSnapshot,
} from '../academyTypes';

describe('academy type contracts', () => {
  it('keeps curriculum, Agent requests, Remotion props, and interaction events compatible', () => {
    const lesson = ACADEMY_CURRICULUM.modules[1].lessons[1];
    const criterion = {
      id: `${lesson.id}-watch-remotion`,
      descriptionKey: 'academy.acceptance.watchRemotion',
      eventTypes: ['remotion_scene_viewed'],
      required: true,
    } satisfies AcademyAcceptanceCriterion;

    const remotionEvent = {
      id: 'event-remotion-1',
      lessonId: lesson.id,
      type: 'remotion_scene_viewed',
      source: 'remotion',
      summary: 'Viewed theta scene',
      timestamp: '2026-05-16T00:00:00.000Z',
      metadata: { sceneId: lesson.manifest.remotionScene.id },
    } satisfies AcademyInteractionEvent;

    const chartEvent = {
      id: 'event-chart-1',
      lessonId: lesson.id,
      type: 'chart_clicked',
      source: 'chart',
      summary: 'Selected DTE 7 point',
      timestamp: '2026-05-16T00:01:00.000Z',
      metadata: {
        point: {
          label: 'DTE 7',
          dte: 7,
          optionValue: 1.24,
        },
      },
    } satisfies AcademyInteractionEvent;

    const snapshot = {
      lessonId: lesson.id,
      tool: lesson.tool,
      dataMode: 'simulation',
      pricing: {
        stock: 100,
        strike: 100,
        dte: 7,
        volatility: 0.35,
        type: 'call',
      },
      selectedChartPoint: chartEvent.metadata.point,
      recentEvents: [remotionEvent, chartEvent],
    } satisfies AcademyRuntimeSnapshot;

    const manifest = lesson.manifest satisfies AcademyLessonManifest;
    const request = {
      language: 'en',
      lessonId: lesson.id,
      intent: 'observe',
      lessonManifest: manifest,
      runtimeSnapshot: snapshot,
      recentEvents: snapshot.recentEvents,
    } satisfies AcademyAgentRequest;

    const remotionProps = getAcademyRemotionProps('en', lesson, snapshot) satisfies AcademyLessonCompositionProps;

    expect(manifest.acceptanceCriteria).toContainEqual(expect.objectContaining({ id: criterion.id }));
    expect(request.lessonManifest.remotionScene.id).toBe(manifest.remotionScene.id);
    expect(remotionProps.activeConcept).toBe(manifest.remotionScene.focusConcept);
    expect(remotionProps.latestEventSummary).toBe(chartEvent.summary);
    expect(remotionProps.selectedChartPointLabel).toContain('DTE 7');
    expect(remotionProps.interactionCount).toBe(2);
    expect(remotionProps.acceptanceCriteria.length).toBeGreaterThan(0);
  });
});
