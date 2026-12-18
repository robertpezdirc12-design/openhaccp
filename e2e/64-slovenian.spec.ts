import { expect, test } from '@playwright/test';
import { signIn } from './helpers.ts';

test('Slovenian: key HACCP pages and language persistence', async ({ page }) => {
  await signIn(page);
  expect((await page.request.put('/api/v1/language', { data: { language: 'sl' } })).ok()).toBe(true);
  try {
    for (const [path, title] of [
      ['', 'Danes'], ['plan', 'Načrt'], ['protokoll', 'Evidenca'],
      ['abweichungen', 'Odstopanja'], ['sensoren', 'Senzorji'],
      ['lieferanten', 'Dobavitelji'], ['export', 'Izvoz'],
    ]) {
      await page.goto(`/app/${path}`);
      await expect(page.locator('html')).toHaveAttribute('lang', 'sl');
      await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
    }
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Izvoz', level: 1 })).toBeVisible();
    expect((await (await page.request.get('/api/v1/auth/me')).json()).uiLanguage).toBe('sl');
  } finally {
    await page.request.put('/api/v1/language', { data: { language: 'de' } });
  }
});

test('server unavailable: the saved Slovenian language is used even when API calls fail', async ({ page }) => {
  await page.context().addCookies([{ name: 'ui_lang', value: 'sl', url: test.info().project.use.baseURL as string }]);
  await page.route('**/api/v1/**', (route) => route.fulfill({ status: 503, body: 'Unavailable' }));
  await page.goto('/app/anmelden');
  await expect(page.locator('html')).toHaveAttribute('lang', 'sl');
  await expect(page.getByRole('alert').getByRole('heading')).toContainText('trenutno ni dosegljiv');
  await expect(page.getByRole('button', { name: 'Poskusi znova' })).toBeVisible();
});
