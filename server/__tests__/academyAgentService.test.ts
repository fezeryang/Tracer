import { describe, expect, it, vi } from 'vitest';
import {
  handleAcademyAgent,
  sanitizeAcademyAgentRequest,
} from '../academyAgentService.js';

describe('academyAgentService', () => {
  it('validates missing lesson id', async () => {
    const result = await handleAcademyAgent({ language: 'en' });

    expect(result.ok).toBe(false);
    expect(result.error).toBe('missing_lesson_id');
  });

  it('sanitizes runtime snapshots and recent events', () => {
    const request = sanitizeAcademyAgentRequest({
      language: 'zh',
      lessonId: 'vega-volatility',
      runtimeSnapshot: {
        dataMode: 'real',
        pricing: { volatility: 0.62, token: 'secret-token' },
        providerResponse: { apiKey: 'secret-key' },
      },
      recentEvents: [
        {
          type: 'slider_changed',
          summary: 'IV moved',
          metadata: {
            value: 0.62,
            authorization: 'bearer secret',
          },
        },
      ],
      progressSummary: {
        cookie: 'private-cookie',
        completedLessonIds: ['options-premium-basics'],
      },
    });

    const serialized = JSON.stringify(request);
    expect(request.language).toBe('zh');
    expect(serialized).toContain('completedLessonIds');
    expect(serialized).toContain('IV moved');
    expect(serialized).not.toContain('secret-token');
    expect(serialized).not.toContain('secret-key');
    expect(serialized).not.toContain('bearer secret');
    expect(serialized).not.toContain('private-cookie');
  });

  it('returns deterministic educational fallback when no model is configured', async () => {
    const result = await handleAcademyAgent({
      language: 'en',
      lessonId: 'theta-time-decay',
      runtimeSnapshot: {
        tool: 'pricing',
        dataMode: 'simulation',
        pricing: { stock: 100, strike: 100, dte: 3, volatility: 0.35, type: 'call' },
      },
      recentEvents: [
        { type: 'slider_changed', summary: 'DTE reduced to 3' },
      ],
    }, {
      providerDeps: { env: {} },
    });

    expect(result.ok).toBe(true);
    expect(result.guidance.observations.length).toBeGreaterThan(0);
    expect(result.guidance.nextTeachingMove).toContain('Theta');
    expect(result.guidance.demoAction?.kind).toBe('set_pricing_params');
    expect(result.guidance.safetyNotes.join(' ')).toContain('educational');
    expect(result.modelRoute.provider).toBe('none');
  });

  it('uses provider JSON and strips unsafe demo actions', async () => {
    const callChatModelProvider = vi.fn(async () => ({
      ok: true,
      provider: 'deepseek' as const,
      model: 'deepseek-test',
      text: JSON.stringify({
        observations: ['The learner changed IV but did not compare premium before and after.'],
        diagnosis: 'They may understand volatility direction but not Vega magnitude.',
        nextTeachingMove: 'Ask them to compare the same contract at two IV levels.',
        demoAction: {
          kind: 'place_trade',
          label: 'Buy this option',
          rationale: 'Unsafe trade action',
          payload: { contracts: 10 },
        },
        safetyNotes: ['Educational only.'],
      }),
      warnings: [],
    }));

    const result = await handleAcademyAgent({
      language: 'en',
      lessonId: 'vega-volatility',
      runtimeSnapshot: { tool: 'pricing', dataMode: 'real' },
    }, {
      callChatModelProvider,
    });

    expect(result.ok).toBe(true);
    expect(callChatModelProvider).toHaveBeenCalledTimes(1);
    expect(result.guidance.diagnosis).toContain('Vega');
    expect(result.guidance.demoAction).toBeUndefined();
    expect(result.warnings).toContain('unsafe_demo_action_removed');
    expect(result.modelRoute.provider).toBe('deepseek');
  });

  it('uses the request lesson manifest for fallback guidance and missing acceptance events', async () => {
    const result = await handleAcademyAgent({
      language: 'en',
      lessonId: 'custom-agent-lesson',
      lessonManifest: {
        concepts: ['calendar spread', 'term structure'],
        remotionScene: {
          id: 'custom-agent-lesson-scene',
          titleKey: 'academy.lessons.custom.title',
          focusConcept: 'calendar spread',
          eventType: 'remotion_scene_viewed',
          durationFrames: 150,
        },
        acceptanceCriteria: [
          {
            id: 'watch-scene',
            descriptionKey: 'academy.acceptance.watchRemotion',
            eventTypes: ['remotion_scene_viewed'],
            required: true,
          },
          {
            id: 'ask-agent',
            descriptionKey: 'academy.acceptance.askAgent',
            eventTypes: ['agent_guidance_requested'],
            required: true,
          },
        ],
        agent: {
          objectives: ['Compare front-month and back-month premium decay.'],
          observe: ['remotion_scene_viewed', 'agent_guidance_requested'],
          misconceptionChecks: ['calendar spread', 'term structure'],
        },
        demoActions: [
          {
            kind: 'set_pricing_params',
            label: 'Show term spread',
            rationale: 'Move DTE to compare two expirations.',
            payload: { dte: 45 },
          },
        ],
      },
      runtimeSnapshot: {
        dataMode: 'simulation',
        recentEvents: [
          {
            lessonId: 'custom-agent-lesson',
            type: 'agent_guidance_requested',
            source: 'agent',
            summary: 'Asked Agent',
          },
        ],
      },
      recentEvents: [
        {
          lessonId: 'custom-agent-lesson',
          type: 'agent_guidance_requested',
          source: 'agent',
          summary: 'Asked Agent',
        },
      ],
    }, {
      providerDeps: { env: {} },
    });

    expect(result.ok).toBe(true);
    expect(result.guidance.observations.join(' ')).toContain('calendar spread');
    expect(result.guidance.observations.join(' ')).toContain('Missing required interaction');
    expect(result.guidance.nextTeachingMove).toContain('front-month');
    expect(result.guidance.demoAction?.label).toBe('Show term spread');
  });
});
