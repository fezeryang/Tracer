import type { NewsItem, NewsSentimentAggregate } from '../types';

export type SentimentLabel = 'Positive' | 'Negative' | 'Neutral';

export interface SentimentKeywordMatch {
  keyword: string;
  direction: 'positive' | 'negative';
  weight: number;
  modifier: number;
  negated: boolean;
  contribution: number;
}

export interface SentimentAnalysisResult {
  sentiment: SentimentLabel;
  score: number;
  matchedKeywords: SentimentKeywordMatch[];
}

const POSITIVE_KEYWORDS: Record<string, number> = {
  beat: 1.4,
  beats: 1.4,
  exceeded: 1.4,
  exceed: 1.3,
  surge: 1.3,
  surged: 1.3,
  jump: 1.1,
  jumped: 1.1,
  rise: 1,
  gain: 1,
  profit: 1,
  upgrade: 1.3,
  upgraded: 1.3,
  bull: 0.8,
  bullish: 1.1,
  growth: 1,
  record: 1.1,
  higher: 0.8,
  strong: 1,
  buy: 0.8,
  outperform: 1.2,
  deal: 0.9,
  agreement: 0.9,
  launch: 1,
  approval: 1.5,
  partnership: 0.9,
  revolutionary: 1.1,
};

const NEGATIVE_KEYWORDS: Record<string, number> = {
  miss: 1.4,
  missed: 1.4,
  delay: 1,
  delayed: 1,
  drop: 1.1,
  dropped: 1.1,
  plunge: 1.4,
  plunged: 1.4,
  fall: 1,
  loss: 1,
  decline: 1,
  downgrade: 1.3,
  downgraded: 1.3,
  bear: 0.8,
  bearish: 1.1,
  weak: 1,
  risk: 0.8,
  crash: 1.6,
  concern: 0.8,
  fail: 1.2,
  failed: 1.2,
  lawsuit: 1.5,
  investigation: 1.4,
  sell: 0.8,
  cut: 1,
  constraint: 0.9,
  headwind: 1,
  headwinds: 1,
  short: 0.7,
};

const NEGATION_TERMS = ['not', 'no', 'never', 'denies', 'denied', 'without', 'failed to'];
const INTENSIFIERS: Record<string, number> = {
  crushed: 1.7,
  crushes: 1.7,
  sharply: 1.45,
  significantly: 1.35,
  strongly: 1.3,
  massive: 1.3,
  major: 1.25,
  slightly: 0.55,
  modestly: 0.65,
  marginally: 0.65,
};

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const keywordRegex = (keyword: string) => new RegExp(`\\b${escapeRegExp(keyword)}\\b`, 'gi');

const contextBefore = (text: string, index: number, windowSize = 36) => (
  text.slice(Math.max(0, index - windowSize), index).toLowerCase()
);

const findModifier = (prefix: string) => {
  const words = prefix.trim().split(/\s+/).slice(-3);
  return words.reduce((modifier, word) => modifier * (INTENSIFIERS[word] || 1), 1);
};

const isNegated = (prefix: string) => NEGATION_TERMS.some((term) => {
  if (term.includes(' ')) return prefix.endsWith(term) || prefix.includes(`${term} `);
  return new RegExp(`\\b${escapeRegExp(term)}\\b\\s*$`).test(prefix) || new RegExp(`\\b${escapeRegExp(term)}\\b\\s+\\w+\\s*$`).test(prefix);
});

const collectMatches = (
  text: string,
  lexicon: Record<string, number>,
  direction: 'positive' | 'negative',
): SentimentKeywordMatch[] => {
  const matches: SentimentKeywordMatch[] = [];
  Object.entries(lexicon).forEach(([keyword, weight]) => {
    const regex = keywordRegex(keyword);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const prefix = contextBefore(text, match.index);
      const negated = isNegated(prefix);
      const modifier = findModifier(prefix);
      const baseContribution = weight * modifier * (direction === 'positive' ? 1 : -1);
      matches.push({
        keyword,
        direction,
        weight,
        modifier,
        negated,
        contribution: negated ? -baseContribution : baseContribution,
      });
    }
  });
  return matches;
};

export const analyzeSentiment = (text: string): SentimentAnalysisResult => {
  const normalizedText = String(text || '');
  const matchedKeywords = [
    ...collectMatches(normalizedText, POSITIVE_KEYWORDS, 'positive'),
    ...collectMatches(normalizedText, NEGATIVE_KEYWORDS, 'negative'),
  ].sort((left, right) => Math.abs(right.contribution) - Math.abs(left.contribution));

  const rawScore = matchedKeywords.reduce((sum, match) => sum + match.contribution, 0);
  const score = Number(clamp(rawScore / 3, -1, 1).toFixed(3));
  const sentiment: SentimentLabel = score > 0.18 ? 'Positive' : score < -0.18 ? 'Negative' : 'Neutral';

  return { sentiment, score, matchedKeywords };
};

export const aggregateNewsSentiment = (news: NewsItem[]): NewsSentimentAggregate => {
  const items = news.map((item) => {
    const analysis = analyzeSentiment(`${item.title || ''} ${item.text || ''}`);
    return { item, analysis };
  });

  const counts: Record<SentimentLabel, number> = { Positive: 0, Negative: 0, Neutral: 0 };
  items.forEach(({ analysis }) => {
    counts[analysis.sentiment] += 1;
  });

  const scores = items.map(({ analysis }) => analysis.score);
  const aggregateScore = Number((scores.reduce((sum, score) => sum + score, 0) / Math.max(scores.length, 1)).toFixed(3));
  const confidenceSpread = scores.length
    ? Number((Math.max(...scores) - Math.min(...scores)).toFixed(3))
    : 0;
  const dominantDirection: SentimentLabel = aggregateScore > 0.18
    ? 'Positive'
    : aggregateScore < -0.18
      ? 'Negative'
      : 'Neutral';

  const topHeadlines = items
    .sort((left, right) => Math.abs(right.analysis.score) - Math.abs(left.analysis.score))
    .slice(0, 3)
    .map(({ item, analysis }) => ({
      title: item.title,
      sentiment: analysis.sentiment,
      score: analysis.score,
      source: item.site,
      publishedDate: item.publishedDate,
    }));

  const chronological = [...items].sort((left, right) => (
    new Date(left.item.publishedDate || 0).getTime() - new Date(right.item.publishedDate || 0).getTime()
  ));
  const velocity = chronological.map(({ analysis }) => Math.round((analysis.score + 1) * 50));

  return {
    aggregateScore,
    dominantDirection,
    confidenceSpread,
    counts,
    topHeadlines,
    velocity,
  };
};
