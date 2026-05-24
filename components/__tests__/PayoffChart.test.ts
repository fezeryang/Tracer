import { describe, expect, it } from 'vitest';
import { buildPayoffChartData } from '../PayoffChart';
import type { StrategyRecommendation } from '../../types';

const strategy: StrategyRecommendation = {
  name: 'Test Spread',
  ticker: 'TEST',
  currentPrice: 100,
  thesis: 'Neutral',
  explanation: '',
  legs: [
    { type: 'call', action: 'buy', strike: 100, premium: 4, expiration: '30d' },
    { type: 'call', action: 'sell', strike: 110, premium: 1.5, expiration: '30d' },
  ],
  maxProfit: 0,
  maxLoss: 0,
  breakEven: [],
  pop: 50,
  riskScore: 5,
  complexity: 'Medium',
};

describe('PayoffChart', () => {
  it('builds agent-readable payoff points with current and expiry P/L', () => {
    const points = buildPayoffChartData(strategy, 21, 0.4);

    expect(points).toHaveLength(81);
    expect(points[0]).toEqual(expect.objectContaining({
      price: expect.any(Number),
      profit: expect.any(Number),
      currentProfit: expect.any(Number),
    }));
    expect(points.some((point) => point.price === 100 || Math.abs(point.price - 100) < 1)).toBe(true);
  });
});
