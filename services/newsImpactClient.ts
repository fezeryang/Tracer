import type { NewsImpactAnalysis, NewsSentimentAggregate } from '../types';
import type { SentimentAnalysisResult } from './sentimentAnalysisService';

export interface NewsImpactRequest {
  ticker: string;
  headline: string;
  publishedTime?: string;
  currentMove: number;
  sentimentPreScore?: SentimentAnalysisResult;
  aggregate?: NewsSentimentAggregate;
}

export interface NewsImpactResponse {
  ok: boolean;
  analysis?: NewsImpactAnalysis;
  error?: string;
  warnings?: string[];
  modelRoute?: {
    provider: string;
    model?: string;
    reason: string;
    requiresApiKey: boolean;
  };
}

export async function analyzeNewsImpact(input: NewsImpactRequest): Promise<NewsImpactResponse> {
  const response = await fetch('/api/academy/news-impact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    return { ok: false, error: `news_impact_http_${response.status}` };
  }

  return await response.json() as NewsImpactResponse;
}
