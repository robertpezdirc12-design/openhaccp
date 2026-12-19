import { expect, test } from '@playwright/test';
import { signIn } from './helpers.ts';

test('guided selection adds only chosen steps and requires a real hazard assessment before saving', async ({ page }) => {
  test.setTimeout(90_000);
  await signIn(page);
  await page.request.put('/api/v1/language', { data: { language: 'sl' } });
  let created = false;
  try {
    const initial = await (await page.request.get('/api/v1/haccp/concept')).json();
    expect(initial.draft).toBeNull();
    expect((await page.request.post('/api/v1/haccp/concept/draft', { data: { from: 'empty' } })).status()).toBe(201);
    created = true;
    await page.goto('/app/haccp-konzept/entwurf');
    const wizard = page.getByRole('region', { name: 'Vodena priprava poteka živil' });
    await wizard.getByRole('button', { name: 'Začni izbiro postopkov' }).click();
    await wizard.getByLabel('Prejem živil', { exact: true }).check();
    await wizard.getByLabel('Toplotna obdelava', { exact: true }).check();
    await expect(wizard.getByLabel('Priprava hrane na terenu', { exact: true })).not.toBeChecked();
    await wizard.getByLabel('Priprava hrane na terenu', { exact: true }).check();
    await wizard.getByRole('button', { name: 'Shrani izbor postopkov' }).click();
    await expect(wizard.getByRole('status')).toContainText('delovni seznam');
    await page.reload();
    await wizard.getByRole('button', { name: 'Začni izbiro postopkov' }).click();
    await expect(wizard.getByLabel('Prejem živil', { exact: true })).toBeChecked();
    await expect(wizard.getByLabel('Toplotna obdelava', { exact: true })).toBeChecked();
    await expect(wizard.getByLabel('Priprava hrane na terenu', { exact: true })).toBeChecked();
    await wizard.getByRole('button', { name: 'Preglej izbor' }).click();
    await expect(wizard).toContainText('nepopolni koraki');
    await expect(wizard.locator('li')).toHaveCount(3);
    expect((await (await page.request.get('/api/v1/haccp/concept')).json()).draft.steps).toEqual([]);
    await wizard.getByRole('button', { name: 'Dodaj imena v osnutek' }).click();
    const steps = page.locator('.cc-edit-list > li');
    await expect(steps).toHaveCount(3);
    await expect(steps.nth(0).getByLabel('Vrsta nevarnosti')).toHaveValue('');
    await expect(steps.nth(0).getByLabel('Razvrstitev')).toHaveValue('');
    const failedSave = page.waitForResponse((r) => r.url().endsWith('/haccp/concept/draft') && r.request().method() === 'PUT');
    await page.getByRole('button', { name: 'Shrani', exact: true }).click();
    expect((await failedSave).status()).toBe(400);
    expect((await (await page.request.get('/api/v1/haccp/concept')).json()).draft.steps).toEqual([]);
    for (let i = 0; i < 3; i++) {
      const step = steps.nth(i);
      if (!(await step.locator('details').evaluate((el: HTMLDetailsElement) => el.open))) await step.locator('summary').click();
      await step.getByLabel('Nevarnost', { exact: true }).fill(`Nevarnost ${i + 1}`);
      await step.getByLabel('Vrsta nevarnosti').selectOption('biological');
      await step.getByLabel('Razvrstitev').selectOption('PRP');
      await step.getByLabel('Ukrep obvladovanja').fill(`Ukrep ${i + 1}`);
    }
    await page.getByRole('button', { name: 'Shrani', exact: true }).click();
    await expect(page.getByText('Osnutek shranjen.')).toBeVisible();
    const saved = (await (await page.request.get('/api/v1/haccp/concept')).json()).draft;
    expect(saved.steps.map((s: { processStep: string }) => s.processStep)).toEqual(['Prejem živil', 'Toplotna obdelava', 'Priprava hrane na terenu']);
    expect(saved.steps.every((s: { classification: string }) => s.classification === 'PRP')).toBe(true);
    await page.reload();
    await expect(steps).toHaveCount(3);
    await wizard.getByRole('button', { name: 'Začni izbiro postopkov' }).click();
    await expect(wizard.getByLabel('Prejem živil — že v osnutku')).toBeChecked();
    await expect(wizard.getByLabel('Prevoz / dostava', { exact: true })).not.toBeChecked();
  } finally {
    if (created) await page.request.delete('/api/v1/haccp/concept/draft');
    await page.request.put('/api/v1/language', { data: { language: 'de' } });
  }
});
