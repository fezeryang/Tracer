import { afterEach, describe, expect, it, vi } from 'vitest';
import type { NewsItem } from '../../types';
import {
  calculateTitleJaccardSimilarity,
  clearVerifiedNewsCache,
  deduplicateNews,
  fetchVerifiedStockNews,
  verifyStockNewsItems,
} from '../newsVerificationService';

const newsItem = (title: string, url: string, site = 'Reuters'): NewsItem => ({
  title,
  image: '',
  site,
  text: '',
  url,
  publishedDate: '2026-05-24T10:00:00.000Z',
  sentiment: 'Neutral',
  sentimentScore: 0,
});

describe('newsVerificationService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    clearVerifiedNewsCache();
  });

  it('uses Jaccard similarity for title overlap without merging short false positives', () => {
    expect(calculateTitleJaccardSimilarity(
      'Nvidia shares rally after major product approval',
      'Nvidia shares rally after product approval',
    )).toBeGreaterThan(0.72);

    const shortItems = verifyStockNewsItems('NVDA', [
      newsItem('AI boom', 'https://example.com/a'),
      newsItem('AI bust', 'https://example.com/b'),
    ]);

    expect(shortItems).toHaveLength(2);
  });

  it('normalizes URL domains before deduplication', () => {
    const verified = verifyStockNewsItems('NVDA', [
      newsItem('Nvidia shares rally after major product approval', 'https://www.reuters.com/markets/nvidia-ai/'),
      newsItem('Nvidia shares rally after product approval', 'https://reuters.com/markets/nvidia-ai'),
    ]);

    const deduped = deduplicateNews(verified);
    expect(deduped).toHaveLength(1);
    expect(deduped[0].duplicateCount).toBe(2);
  });

  it('caches verified news until force refresh', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [newsItem('Company beats expectations', 'https://example.com/1')],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [newsItem('Company faces lawsuit', 'https://example.com/2')],
      });
    vi.stubGlobal('fetch', fetchMock);

    const first = await fetchVerifiedStockNews('AAPL');
    const cached = await fetchVerifiedStockNews('AAPL');
    const refreshed = await fetchVerifiedStockNews('AAPL', { forceRefresh: true });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(first[0].title).toBe(cached[0].title);
    expect(refreshed[0].title).toBe('Company faces lawsuit');
  });
});
