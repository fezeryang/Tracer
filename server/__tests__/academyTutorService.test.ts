import { describe, expect, it, vi } from 'vitest';
import {
  handleAcademyTutor,
  sanitizeAcademyTutorRequest,
} from '../academyTutorService.js';

describe('academyTutorService', () => {
  it('validates missing lesson id', async () => {
    const result = await handleAcademyTutor({ language: 'en', userAnswer: 'delta' });

    expect(result.ok).toBe(false);
    expect(result.error).toBe('missing_lesson_id');
  });

  it('sanitizes snapshots and removes secret-like fields', () => {
    const request = sanitizeAcademyTutorRequest({
      language: 'zh',
      lessonId: 'delta-direction',
      userAnswer: 'Delta rises',
      academySnapshot: {
        pricing: { stock: 100, token: 'secret-token' },
        rawProviderResponse: { apiKey: 'secret-key' },
        nested: { authorization: 'bearer secret', safe: 'value' },
      },
      progressSummary: {
        completedLessonIds: ['options-premium-basics'],
        cookie: 'private',
      },
    });

    const serialized = JSON.stringify(request);
    expect(request.language).toBe('zh');
    expect(serialized).toContain('safe');
    expect(serialized).not.toContain('secret-token');
    expect(serialized).not.toContain('secret-key');
    expect(serialized).not.toContain('authorization');
    expect(serialized).not.toContain('cookie');
  });

  it('returns deterministic educational fallback when no model is configured', async () => {
    const result = await handleAcademyTutor({
      language: 'en',
      lessonId: 'theta-time-decay',
      userAnswer: 'Theta means time decay causes options to lose extrinsic value as time passes.',
      academySnapshot: { lessonTool: 'pricing' },
    }, {
      providerDeps: { env: {} },
    });

    expect(result.ok).toBe(true);
    expect(result.feedback.score).toBeGreaterThanOrEqual(60);
    expect(result.feedback.passed).toBe(true);
    expect(result.feedback.safetyNotes.join(' ')).toContain('educational');
    expect(result.modelRoute.provider).toBe('none');
  });

  it('uses the course passing threshold for fallback feedback', async () => {
    const result = await handleAcademyTutor({
      language: 'en',
      lessonId: 'delta-direction',
      userAnswer: 'Delta measures directional exposure.',
    }, {
      providerDeps: { env: {} },
    });

    expect(result.ok).toBe(true);
    expect(result.feedback.score).toBeLessThan(70);
    expect(result.feedback.passed).toBe(false);
  });

  it('uses provider text when available and still returns structured feedback', async () => {
    const callChatModelProvider = vi.fn(async () => ({
      ok: true,
      provider: 'deepseek' as const,
      model: 'deepseek-test',
      text: JSON.stringify({
        explanation: 'Delta links the option to directional movement.',
        hint: 'Compare low and high delta contracts.',
        score: 88,
        passed: true,
        misconceptions: [],
        nextAction: 'Move to theta.',
        safetyNotes: ['Educational only.'],
      }),
      warnings: [],
    }));

    const result = await handleAcademyTutor({
      language: 'en',
      lessonId: 'delta-direction',
      userAnswer: 'Delta measures option price sensitivity to a $1 stock move.',
    }, {
      callChatModelProvider,
    });

    expect(result.ok).toBe(true);
    expect(callChatModelProvider).toHaveBeenCalledTimes(1);
    expect(result.feedback.score).toBe(88);
    expect(result.feedback.explanation).toContain('Delta');
    expect(result.modelRoute.provider).toBe('deepseek');
  });
});
