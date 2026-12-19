import { expect, test } from '@playwright/test';
import { signIn } from './helpers.ts';

test('new templates after a Slovenian pack start without default German limits or scheduled dues', async ({ page }) => {
  await signIn(page);
  await page.request.put('/api/v1/language', { data: { language: 'sl' } });
  try {
    const installed = await page.request.post('/api/v1/packs/sl_restaurant/install', { headers: { 'idempotency-key': crypto.randomUUID() }, data: { businessType: 'restaurant' } });
    expect(installed.status()).toBe(200);
    await page.goto('/app/plan/vorlagen/neu');
    const sheet = page.getByRole('dialog', { name: 'Nova predloga' });
    await expect(sheet).toContainText('brez samodejne temperaturne meje');
    await expect(sheet.getByLabel('Kdaj', { exact: true })).toHaveValue('on_demand');
    await expect(sheet.getByLabel('Omejitev', { exact: true })).toHaveValue('none');
    await sheet.getByLabel('Vrsta kontrole').selectOption('hot_holding');
    await expect(sheet.getByLabel('Omejitev', { exact: true })).toHaveValue('none');
    await expect(sheet.getByLabel('Kdaj', { exact: true })).toHaveValue('on_demand');
  } finally {
    await page.request.put('/api/v1/language', { data: { language: 'de' } });
  }
});
