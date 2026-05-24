export interface NewsImpactInput {
  ticker?: string;
  headline?: string;
  publishedTime?: string;
  currentMove?: number;
  currentMovePercent?: number;
  sentimentPreScore?: unknown;
  aggregate?: unknown;
}

export interface HeadlineSentimentScore {
  sentiment: 'Positive' | 'Negative' | 'Neutral';
  score: number;
  sentimentScore: number;
  matchedKeywords: string[];
}

export function scoreHeadlineSentiment(headline?: string): HeadlineSentimentScore;

export function handleNewsImpact(
  body?: NewsImpactInput,
  deps?: { fetch?: typeof fetch }
): Promise<{
  ok: boolean;
  error?: string;
  analysis?: {
    headline: string;
    ticker: string;
    publishedTime: string;
    sentimentScore: number;
    predictedMoveLow: number;
    predictedMoveHigh: number;
    currentMove: number;
    remainingAlpha: number;
    confidence: number;
    reasoning: string;
    similarEvents: Array<{
      event: string;
      date: string;
      ticker: string;
      movePercent: number;
      similarity: number;
    }>;
    verdict: 'Positive Event Signal' | 'Negative Event Signal' | 'Mixed Event Signal' | 'Likely Priced In' | 'Needs More Evidence';
  };
  modelRoute?: {
    provider: string;
    model?: string;
    reason: string;
    requiresApiKey: boolean;
  };
  warnings?: string[];
}>;
