import { describe, expect, it } from 'vitest';
import { aggregateNewsSentiment, analyzeSentiment } from '../sentimentAnalysisService';
import type { NewsItem } from '../../types';

describe('sentimentAnalysisService', () => {
  it('uses word boundaries so partial words do not match', () => {
    const bulletin = analyzeSentiment('The company posted a neutral bulletin about operations.');
    const bull = analyzeSentiment('The company posted a bullish operating update.');

    expect(bulletin.sentiment).toBe('Neutral');
    expect(bulletin.matchedKeywords.map((match) => match.keyword)).not.toContain('bull');
    expect(bull.sentiment).toBe('Positive');
  });

  it('handles negation before positive and negative keywords', () => {
    const notStrong = analyzeSentiment('Management said demand was not strong this quarter.');
    const deniesCrash = analyzeSentiment('The company denies crash rumors after a volatile session.');

    expect(notStrong.sentiment).toBe('Negative');
    expect(notStrong.matchedKeywords.some((match) => match.keyword === 'strong' && match.negated)).toBe(true);
    expect(deniesCrash.sentiment).toBe('Positive');
    expect(deniesCrash.matchedKeywords.some((match) => match.keyword === 'crash' && match.negated)).toBe(true);
  });

  it('weights degree modifiers', () => {
    const slightBeat = analyzeSentiment('The company slightly beat estimates.');
    const crushedBeat = analyzeSentiment('The company crushed estimates and beat expectations.');

    expect(crushedBeat.score).toBeGreaterThan(slightBeat.score);
    expect(slightBeat.sentiment).toBe('Positive');
  });

  it('aggregates all headlines into counts, top headlines, and velocity', () => {
    const news: NewsItem[] = [
      {
        title: 'Company beats expectations after product approval',
        image: '',
        site: 'Reuters',
        text: '',
        url: 'https://example.com/1',
        publishedDate: '2026-05-24T10:00:00.000Z',
        sentiment: 'Neutral',
        sentimentScore: 0,
      },
      {
        title: 'Company faces lawsuit and supply chain headwinds',
        image: '',
        site: 'CNBC',
        text: '',
        url: 'https://example.com/2',
        publishedDate: '2026-05-24T11:00:00.000Z',
        sentiment: 'Neutral',
        sentimentScore: 0,
      },
      {
        title: 'Company posts operational update',
        image: '',
        site: 'MarketWatch',
        text: '',
        url: 'https://example.com/3',
        publishedDate: '2026-05-24T12:00:00.000Z',
        sentiment: 'Neutral',
        sentimentScore: 0,
      },
    ];

    const aggregate = aggregateNewsSentiment(news);

    expect(aggregate.counts.Positive).toBe(1);
    expect(aggregate.counts.Negative).toBe(1);
    expect(aggregate.counts.Neutral).toBe(1);
    expect(aggregate.topHeadlines).toHaveLength(3);
    expect(aggregate.velocity).toHaveLength(3);
  });
});
