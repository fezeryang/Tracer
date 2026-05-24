const DEFAULT_DEEPSEEK_BASE_URL = 'https://api.deepseek.com';
const DEFAULT_DEEPSEEK_MODEL = 'deepseek-v4-flash';
const NEWS_IMPACT_TIMEOUT_MS = 45000;

const POSITIVE_TERMS = ['beat', 'beats', 'exceeded', 'surge', 'jump', 'gain', 'upgrade', 'approval', 'partnership', 'record', 'strong', 'outperform', 'launch'];
const NEGATIVE_TERMS = ['miss', 'missed', 'delay', 'drop', 'plunge', 'loss', 'decline', 'downgrade', 'weak', 'lawsuit', 'investigation', 'headwind', 'crash'];

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const round = (value) => Number(Number(value || 0).toFixed(2));

const extractJsonCandidate = (rawText) => {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return null;
  try {
    JSON.parse(trimmed);
    return trimmed;
  } catch {
    // Continue with tolerant extraction.
  }
  const codeBlockMatch = trimmed.match(/```json\s*([\s\S]*?)```/i) || trimmed.match(/```\s*([\s\S]*?)```/i);
  if (codeBlockMatch?.[1]) return codeBlockMatch[1].trim();
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  return firstBrace >= 0 && lastBrace > firstBrace ? trimmed.slice(firstBrace, lastBrace + 1) : null;
};

const keywordMatches = (text, words) => words.filter((word) => new RegExp(`\\b${word}\\b`, 'i').test(text));

export const scoreHeadlineSentiment = (headline = '') => {
  const text = String(headline || '');
  const positive = keywordMatches(text, POSITIVE_TERMS);
  const negative = keywordMatches(text, NEGATIVE_TERMS);
  const raw = positive.length - negative.length;
  const score = clamp(raw / 3, -1, 1);
  const sentiment = score > 0.18 ? 'Positive' : score < -0.18 ? 'Negative' : 'Neutral';
  return {
    sentiment,
    score,
    sentimentScore: Math.round((score + 1) * 50),
    matchedKeywords: [...positive, ...negative],
  };
};

const buildFallbackAnalysis = ({ ticker, headline, publishedTime, currentMove }) => {
  const sentiment = scoreHeadlineSentiment(headline);
  const direction = sentiment.sentiment === 'Positive' ? 1 : sentiment.sentiment === 'Negative' ? -1 : 0;
  const baseMove = Math.max(1, Math.abs(sentiment.score) * 4);
  const predictedMoveLow = direction === 0 ? currentMove - 1 : currentMove + direction * baseMove * 0.55;
  const predictedMoveHigh = direction === 0 ? currentMove + 1 : currentMove + direction * baseMove * 1.15;
  const low = Math.min(predictedMoveLow, predictedMoveHigh);
  const high = Math.max(predictedMoveLow, predictedMoveHigh);
  const average = (low + high) / 2;
  const pricedIn = Math.abs(average - currentMove) < 0.75;

  return {
    headline,
    ticker,
    publishedTime,
    sentimentScore: sentiment.sentimentScore,
    predictedMoveLow: round(low),
    predictedMoveHigh: round(high),
    currentMove: round(currentMove),
    remainingAlpha: round(average - currentMove),
    confidence: sentiment.matchedKeywords.length > 0 ? 62 : 42,
    reasoning: sentiment.sentiment === 'Neutral'
      ? 'Fallback analysis found mixed or weak headline sentiment, so the predicted range stays close to the current move.'
      : `Fallback analysis found ${sentiment.sentiment.toLowerCase()} financial sentiment terms and estimated a cautious event range from the current move.`,
    similarEvents: [
      {
        event: `${sentiment.sentiment} headline reaction`,
        date: new Date(publishedTime).toISOString().slice(0, 10),
        ticker,
        movePercent: round(average),
        similarity: sentiment.matchedKeywords.length > 0 ? 68 : 45,
        description: `Comparable ${sentiment.sentiment.toLowerCase()} event for ${ticker}.`,
      },
    ],
    verdict: pricedIn
      ? 'Likely Priced In'
      : sentiment.sentiment === 'Positive'
        ? 'Positive Event Signal'
        : sentiment.sentiment === 'Negative'
          ? 'Negative Event Signal'
          : 'Needs More Evidence',
  };
};

const normalizeAnalysis = (value, fallback) => {
  const predictedMoveLow = round(value?.predictedMoveLow ?? fallback.predictedMoveLow);
  const predictedMoveHigh = round(value?.predictedMoveHigh ?? fallback.predictedMoveHigh);
  const low = Math.min(predictedMoveLow, predictedMoveHigh);
  const high = Math.max(predictedMoveLow, predictedMoveHigh);
  const currentMove = round(value?.currentMove ?? fallback.currentMove);
  const average = (low + high) / 2;
  const allowedVerdicts = new Set([
    'Positive Event Signal',
    'Negative Event Signal',
    'Mixed Event Signal',
    'Likely Priced In',
    'Needs More Evidence',
  ]);

  return {
    headline: String(value?.headline || fallback.headline).slice(0, 300),
    ticker: String(value?.ticker || fallback.ticker).toUpperCase().slice(0, 12),
    publishedTime: String(value?.publishedTime || fallback.publishedTime),
    sentimentScore: clamp(Math.round(Number(value?.sentimentScore ?? fallback.sentimentScore)), 0, 100),
    predictedMoveLow: low,
    predictedMoveHigh: high,
    currentMove,
    remainingAlpha: round(value?.remainingAlpha ?? average - currentMove),
    confidence: clamp(Math.round(Number(value?.confidence ?? fallback.confidence)), 0, 100),
    reasoning: String(value?.reasoning || fallback.reasoning).slice(0, 1200),
    similarEvents: Array.isArray(value?.similarEvents)
      ? value.similarEvents.slice(0, 5).map((event) => ({
          event: String(event?.event || 'Comparable event').slice(0, 120),
          date: String(event?.date || fallback.publishedTime).slice(0, 20),
          ticker: String(event?.ticker || fallback.ticker).toUpperCase().slice(0, 12),
          movePercent: round(event?.movePercent),
          similarity: clamp(Math.round(Number(event?.similarity || 0)), 0, 100),
          description: String(event?.description || '').slice(0, 300),
        }))
      : fallback.similarEvents,
    verdict: allowedVerdicts.has(value?.verdict) ? value.verdict : fallback.verdict,
  };
};

const buildPrompt = ({ ticker, headline, currentMove, sentimentPreScore, aggregate }) => (
  `Return JSON only. Analyze short-term market impact for a news headline without giving trading advice.

Input:
${JSON.stringify({ ticker, headline, currentMove, sentimentPreScore, aggregate }, null, 2)}

Schema:
{
  "headline": string,
  "ticker": string,
  "publishedTime": string,
  "sentimentScore": number,
  "predictedMoveLow": number,
  "predictedMoveHigh": number,
  "currentMove": number,
  "remainingAlpha": number,
  "confidence": number,
  "reasoning": string,
  "similarEvents": [{"event": string, "date": string, "ticker": string, "movePercent": number, "similarity": number, "description": string}],
  "verdict": "Positive Event Signal" | "Negative Event Signal" | "Mixed Event Signal" | "Likely Priced In" | "Needs More Evidence"
}

For each similar event, include a description (1-2 sentences) explaining what happened and why it is comparable.`
);

export const handleNewsImpact = async (body = {}, deps = {}) => {
  const ticker = String(body.ticker || '').trim().toUpperCase();
  const headline = String(body.headline || '').trim();
  const currentMove = Number(body.currentMove ?? body.currentMovePercent ?? 0);
  const publishedTime = String(body.publishedTime || new Date().toISOString());

  if (!ticker || !headline) {
    return { ok: false, error: 'ticker_and_headline_required' };
  }

  const sentimentPreScore = body.sentimentPreScore || scoreHeadlineSentiment(headline);
  const fallback = buildFallbackAnalysis({ ticker, headline, publishedTime, currentMove });

  if (!process.env.DEEPSEEK_API_KEY) {
    return {
      ok: true,
      analysis: fallback,
      modelRoute: { provider: 'local', reason: 'deepseek_key_missing', requiresApiKey: false },
      warnings: ['AI provider unavailable; used deterministic fallback.'],
    };
  }

  const fetchImpl = deps.fetch || fetch;
  const baseUrl = process.env.DEEPSEEK_BASE_URL || DEFAULT_DEEPSEEK_BASE_URL;
  const model = process.env.DEEPSEEK_MODEL || DEFAULT_DEEPSEEK_MODEL;

  try {
    const response = await fetchImpl(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: 'You are a cautious financial news impact analyst. Do not provide investment advice, ratings, target prices, or trade instructions.',
          },
          {
            role: 'user',
            content: buildPrompt({
              ticker,
              headline,
              currentMove,
              sentimentPreScore,
              aggregate: body.aggregate || null,
            }),
          },
        ],
        temperature: 0.2,
      }),
      signal: AbortSignal.timeout(NEWS_IMPACT_TIMEOUT_MS),
    });

    if (!response.ok) {
      return {
        ok: true,
        analysis: fallback,
        modelRoute: { provider: 'local', reason: `deepseek_status_${response.status}`, requiresApiKey: false },
        warnings: ['AI provider failed; used deterministic fallback.'],
      };
    }

    const data = await response.json();
    const candidate = extractJsonCandidate(data?.choices?.[0]?.message?.content);
    const parsed = candidate ? JSON.parse(candidate) : null;
    return {
      ok: true,
      analysis: normalizeAnalysis(parsed, fallback),
      modelRoute: { provider: 'deepseek', model, reason: 'ai_success', requiresApiKey: true },
      warnings: [],
    };
  } catch (error) {
    return {
      ok: true,
      analysis: fallback,
      modelRoute: { provider: 'local', reason: 'ai_exception', requiresApiKey: false },
      warnings: [error instanceof Error ? error.message : 'AI provider failed; used deterministic fallback.'],
    };
  }
};
