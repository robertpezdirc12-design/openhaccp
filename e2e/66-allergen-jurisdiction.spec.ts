import { expect, test } from '@playwright/test';
import { signIn } from './helpers.ts';

test('allergen country is an explicit choice independent of interface language', async ({ page }) => {
  await signIn(page);
  const previous = await (await page.request.get('/api/v1/plan/settings')).json();
  await page.request.put('/api/v1/language', { data: { language: 'sl' } });
  try {
    await page.goto('/app/plan/einstellungen');
    const country = page.getByLabel('Država za informacije o alergenih');
    await expect(country).toBeVisible();
    await country.selectOption('SI');
    await expect(page.getByText('Za Slovenijo: alergene je treba navesti', { exact: false })).toBeVisible();
    await expect(page.getByText('Gostje informacije o alergenih dobijo ustno')).toHaveCount(0);
    await page.getByRole('button', { name: 'Shrani', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Shranjeno');
    await page.reload();
    await expect(country).toHaveValue('SI');
    expect((await (await page.request.get('/api/v1/plan/settings')).json()).allergenJurisdiction).toBe('SI');
    await country.selectOption('DE');
    await expect(page.getByText('Gostje informacije o alergenih dobijo ustno')).toBeVisible();
  } finally {
    await page.request.patch('/api/v1/plan/settings', { headers: { 'if-match': '*' }, data: { allergenJurisdiction: previous.allergenJurisdiction, oralAllergenNotice: previous.oralAllergenNotice } });
    await page.request.put('/api/v1/language', { data: { language: 'de' } });
  }
});
