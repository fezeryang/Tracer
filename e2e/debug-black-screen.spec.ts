import { test } from '@playwright/test';

test('debug black screen on local app', async ({ page }) => {
  const consoleMessages: string[] = [];
  const pageErrors: string[] = [];

  page.on('console', (msg) => {
    consoleMessages.push(`[${msg.type()}] ${msg.text()}`);
  });

  page.on('pageerror', (error) => {
    pageErrors.push(error.message);
  });

  await page.addInitScript(() => {
    window.localStorage.setItem('volt-language', 'en');
    window.localStorage.setItem(
      'nux-session',
      JSON.stringify({
        userId: 'debug-user',
        name: 'Debug User',
        sessionId: 'debug-session',
        loginTime: new Date().toISOString(),
      }),
    );
  });

  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);

  const bodyText = await page.locator('body').innerText();
  const rootHtml = await page.locator('#root').innerHTML().catch(() => '');

  console.log(`BODY_TEXT=${JSON.stringify(bodyText.slice(0, 1200))}`);
  console.log(`ROOT_HTML=${JSON.stringify(rootHtml.slice(0, 1200))}`);
  console.log(`CONSOLE_MESSAGES=${JSON.stringify(consoleMessages)}`);
  console.log(`PAGE_ERRORS=${JSON.stringify(pageErrors)}`);
});
