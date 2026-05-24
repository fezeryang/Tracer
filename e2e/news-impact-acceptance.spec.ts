import { test, expect } from '@playwright/test';

test.describe('News impact analysis', () => {
  test('uses server impact analysis and renders aggregate headlines', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.route('**/api/quote/NVDA', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          symbol: 'NVDA',
          price: 120,
          change: 3,
          changePercent: 2.5,
          source: 'E2E Mock',
        }),
      });
    });

    await page.route('**/api/news/NVDA', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            title: 'NVDA beats expectations after AI product approval',
            text: 'Revenue beat estimates and product approval expanded demand.',
            image: '',
            site: 'Reuters',
            url: 'https://example.com/nvda-approval',
            publishedDate: '2026-05-24T10:00:00.000Z',
          },
          {
            title: 'NVDA faces supply chain headwinds in new report',
            text: 'Analysts cite headwinds and delivery risk.',
            image: '',
            site: 'CNBC',
            url: 'https://example.com/nvda-headwinds',
            publishedDate: '2026-05-24T11:00:00.000Z',
          },
          {
            title: 'NVDA posts operational update',
            text: 'The company described normal operations.',
            image: '',
            site: 'MarketWatch',
            url: 'https://example.com/nvda-update',
            publishedDate: '2026-05-24T12:00:00.000Z',
          },
        ]),
      });
    });

    await page.route('**/api/academy/news-impact', async (route) => {
      const request = route.request().postDataJSON();
      expect(request.aggregate.topHeadlines.length).toBe(3);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          analysis: {
            headline: request.headline,
            ticker: 'NVDA',
            publishedTime: '2026-05-24T10:00:00.000Z',
            sentimentScore: 76,
            predictedMoveLow: 3.2,
            predictedMoveHigh: 6.4,
            currentMove: 2.5,
            remainingAlpha: 2.3,
            confidence: 82,
            reasoning: 'Mocked AI analysis used for E2E validation.',
            similarEvents: [
              { event: 'AI product approval', date: '2025-06-01', ticker: 'NVDA', movePercent: 5.8, similarity: 88 },
            ],
            verdict: 'Positive Event Signal',
          },
          modelRoute: {
            provider: 'mock',
            reason: 'e2e',
            requiresApiKey: false,
          },
          warnings: [],
        }),
      });
    });

    await page.addInitScript(() => {
      window.localStorage.setItem('volt-language', 'en');
      window.localStorage.setItem('nux-session', JSON.stringify({
        username: 'impact-qa',
        sessionId: 'impact-qa-session',
        loginTime: new Date().toISOString(),
      }));
    });

    await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Impact' }).click();
    await expect(page.getByRole('heading', { name: 'News Impact Analysis', level: 1 })).toBeVisible();
    await page.getByPlaceholder('Ticker').fill('NVDA');
    await page.getByRole('button', { name: 'Predict' }).click();

    await expect(page.getByText('Positive Event Signal')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('Top Headlines')).toBeVisible();
    await expect(page.getByText('NVDA beats expectations after AI product approval', { exact: true })).toBeVisible();
    await expect(page.getByText('Sentiment Velocity')).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
});
