import { expect, test } from '@playwright/test';
import { signIn } from './helpers.ts';

test('a user can tailor a Slovenian template and retain its previous definition', async ({ page }) => {
  await signIn(page);
  await page.request.put('/api/v1/language', { data: { language: 'sl' } });
  try {
    expect((await page.request.post('/api/v1/packs/sl_restaurant/install', { data: { businessType: 'restaurant' } })).ok()).toBe(true);
    const templates = await (await page.request.get('/api/v1/plan/templates')).json();
    const template = templates.find((t: { key: string }) => t.key === 'sl_ciscenje');
    expect(template).toBeTruthy();
    const before = await (await page.request.get(`/api/v1/plan/templates/${template.id}`)).json();
    const oldVersion = before.template.currentVersion;
    const oldLabel = before.versions[0].definition.fields[0].label;
    await page.goto(`/app/plan/vorlagen/${template.id}`);
    const sheet = page.getByRole('dialog');
    await expect(sheet).toContainText('Spodaj lahko sam spremeniš ime');
    await sheet.getByLabel('Kdaj', { exact: true }).selectOption('daily');
    await sheet.getByRole('button', { name: 'Shrani', exact: true }).click();
    await expect.poll(async () => (await (await page.request.get(`/api/v1/plan/templates/${template.id}`)).json()).template.schedule.kind).toBe('daily');
    await sheet.getByRole('button', { name: 'Spremeni polja' }).click();
    await sheet.locator('.plan-fieldcard').first().getByLabel('Oznaka').fill('Moje območje čiščenja');
    await sheet.locator('.plan-fieldcard').first().getByLabel('Največja dolžina besedila (neobvezno)').fill('160');
    await sheet.getByLabel('Kaj si spremenil/a in zakaj?').fill('Prilagoditev lastnemu obratu');
    const posted = page.waitForRequest((r) => r.url().endsWith(`/plan/templates/${template.id}/versions`) && r.method() === 'POST');
    await sheet.getByRole('button', { name: `Shrani različico ${oldVersion + 1}` }).click();
    expect((await posted).postDataJSON().expectedVersion).toBe(oldVersion);
    await expect(sheet.getByText('Moje območje čiščenja')).toBeVisible();
    const after = await (await page.request.get(`/api/v1/plan/templates/${template.id}`)).json();
    expect(after.versions[0].definition.fields[0].label).toBe('Moje območje čiščenja');
    expect(after.versions[0].definition.fields[0].maxLength).toBe(160);
    expect(after.versions[1].definition.fields[0].label).toBe(oldLabel);
  } finally {
    await page.request.put('/api/v1/language', { data: { language: 'de' } });
  }
});
