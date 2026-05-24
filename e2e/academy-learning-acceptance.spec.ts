import { test, expect } from '@playwright/test';

test.describe('Academy learning acceptance', () => {
  test('lesson runtime sends manifest context to Agent and applies confirmed demo action', async ({ page }) => {
    const agentRequests: unknown[] = [];

    await page.route('**/api/academy/agent', async (route) => {
      agentRequests.push(route.request().postDataJSON());
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          guidance: {
            observations: ['Manifest connected to runtime context.'],
            diagnosis: 'The learner changed a pricing input and should connect it to breakeven.',
            nextTeachingMove: 'Apply a small demo and explain why breakeven includes premium.',
            demoAction: {
              kind: 'set_pricing_params',
              label: 'Move spot above strike',
              rationale: 'Show how moneyness changes before breakeven is reached.',
              payload: { stock: 108, strike: 100 },
            },
            safetyNotes: ['Educational only.'],
          },
          modelRoute: {
            provider: 'local',
            role: 'academy_agent',
            reason: 'e2e_mock',
            requiresApiKey: false,
          },
          warnings: [],
        }),
      });
    });

    await page.addInitScript(() => {
      window.localStorage.setItem('volt-language', 'en');
      window.localStorage.setItem('nux-session', JSON.stringify({
        username: 'academy-qa',
        sessionId: 'academy-qa-session',
        loginTime: new Date().toISOString(),
      }));
      window.localStorage.removeItem('nux_academy_layout_v1');
      window.localStorage.removeItem('nux_academy_progress_v1');
      window.localStorage.removeItem('nux_sidebar_collapsed_v1');
    });

    await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Academy' }).click();

    await expect(page.getByText('Research Academy')).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: /Moneyness and Breakeven/i }).click();
    await expect(page.getByText(/Move spot and strike/i)).toBeVisible();
    await expect(page.getByText(/Market Inputs/i)).toBeVisible();

    await page.locator('input[type="number"]').first().fill('108');
    await page.waitForTimeout(250);

    await page.getByRole('button', { name: 'Observe' }).click();
    await expect(page.getByText('Manifest connected to runtime context.')).toBeVisible({ timeout: 15000 });

    expect(agentRequests.length).toBe(1);
    const request = agentRequests[0] as {
      lessonManifest?: {
        acceptanceCriteria?: unknown[];
        remotionScene?: { eventType?: string };
      };
      recentEvents?: Array<{ type?: string }>;
    };
    expect(request.lessonManifest?.acceptanceCriteria?.length).toBeGreaterThanOrEqual(4);
    expect(request.lessonManifest?.remotionScene?.eventType).toBe('remotion_scene_viewed');
    expect(request.recentEvents?.some((event) => event.type === 'slider_changed')).toBe(true);

    await page.getByRole('button', { name: 'Apply Demo' }).click();
    await expect(page.getByText('Demo action applied')).toBeVisible();
  });
});
