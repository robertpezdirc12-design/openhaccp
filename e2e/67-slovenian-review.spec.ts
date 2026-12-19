import { expect, test } from '@playwright/test';
import { signIn } from './helpers.ts';

test('Slovenian starter review links to the actual templates and warns about manual controls', async ({ page }) => {
  await signIn(page);
  await page.request.put('/api/v1/language', { data: { language: 'sl' } });
  try {
    const installed = await page.request.post('/api/v1/packs/sl_restaurant/install', { headers: { 'idempotency-key': crypto.randomUUID() }, data: { businessType: 'restaurant' } });
    expect(installed.status()).toBe(200);
    await page.goto('/app/plan/vorlagen');
    const review = page.getByRole('region', { name: 'Pregled slovenskega začetnega paketa' });
    await expect(review).toContainText('ne pravne skladnosti');
    await review.getByText('Preveri predloge', { exact: false }).click();
    await expect(review).toContainText('Na zahtevo; brez samodejnega roka');
    await expect(review).toContainText('Temperaturna polja brez samodejne meje');
    await review.getByRole('link', { name: 'Pregled hladnega shranjevanja' }).click();
    await expect(page).toHaveURL(/\/plan\/vorlagen\//);
  } finally {
    await page.request.put('/api/v1/language', { data: { language: 'de' } });
  }
});
