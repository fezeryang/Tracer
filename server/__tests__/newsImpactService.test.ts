import { describe, expect, it } from 'vitest';
import { handleNewsImpact, scoreHeadlineSentiment } from '../newsImpactService.js';

describe('newsImpactService', () => {
  const restoreDeepSeekKey = (value: string | undefined) => {
    if (value === undefined) {
      delete process.env.DEEPSEEK_API_KEY;
      return;
    }
    process.env.DEEPSEEK_API_KEY = value;
  };

  it('validates required input', async () => {
    const result = await handleNewsImpact({ ticker: 'AAPL' });
    expect(result.ok).toBe(false);
    expect(result.error).toBe('ticker_and_headline_required');
  });

  it('returns deterministic fallback when AI key is unavailable', async () => {
    const original = process.env.DEEPSEEK_API_KEY;
    delete process.env.DEEPSEEK_API_KEY;

    const result = await handleNewsImpact({
      ticker: 'NVDA',
      headline: 'NVDA beats estimates after AI product approval',
      currentMove: 2.5,
    });

    restoreDeepSeekKey(original);

    expect(result.ok).toBe(true);
    expect(result.analysis?.ticker).toBe('NVDA');
    expect(result.analysis?.sentimentScore).toBeGreaterThan(50);
    expect(result.modelRoute?.provider).toBe('local');
  });

  it('uses fallback numeric ranges when AI response omits optional movement fields', async () => {
    const original = process.env.DEEPSEEK_API_KEY;
    process.env.DEEPSEEK_API_KEY = 'test-key';

    const fetchMock = (async () => ({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                headline: 'NVDA beats estimates after AI product approval',
                ticker: 'NVDA',
                confidence: 91,
                verdict: 'Positive Event Signal',
              }),
            },
          },
        ],
      }),
    })) as unknown as typeof fetch;

    const result = await handleNewsImpact({
      ticker: 'NVDA',
      headline: 'NVDA beats estimates after AI product approval',
      currentMove: 2.5,
    }, { fetch: fetchMock });

    restoreDeepSeekKey(original);

    expect(result.ok).toBe(true);
    expect(result.analysis?.predictedMoveLow).toBeGreaterThan(0);
    expect(result.analysis?.predictedMoveHigh).toBeGreaterThan(result.analysis?.predictedMoveLow || 0);
    expect(result.analysis?.currentMove).toBe(2.5);
  });

  it('scores headline sentiment with word boundaries', () => {
    expect(scoreHeadlineSentiment('A neutral bulletin').sentiment).toBe('Neutral');
    expect(scoreHeadlineSentiment('A bullish approval headline').sentiment).toBe('Positive');
  });
});
