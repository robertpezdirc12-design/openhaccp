import { expect, test } from '@playwright/test';
import { signIn } from './helpers.ts';

test('Slovenian manual staff reminders and private training appendix', async ({ page }) => {
  await signIn(page);
  await page.request.put('/api/v1/language', { data: { language: 'sl' } });
  const previous = await (await page.request.get('/api/v1/staff/settings')).json();
  try {
    expect((await page.request.post('/api/v1/packs/sl_restaurant/install', { headers: { 'idempotency-key': crypto.randomUUID() }, data: { businessType: 'restaurant' } })).ok()).toBe(true);
    const person = await (await page.request.post('/api/v1/staff', { data: { firstName: 'Tina', lastName: 'RocniOpomnik', kitchenRole: 'helper' } })).json();
    expect((await page.request.post(`/api/v1/staff/${person.personId}/records`, { data: { kind: 'other_training', doneOn: '2020-01-01', nextDueOn: '2021-01-01', topics: 'Higiena živil' } })).status()).toBe(201);
    await page.goto('/app/team');
    await page.getByLabel('Način opomnikov zaposlenih').selectOption('manual');
    await page.getByRole('button', { name: 'Shrani razmike' }).click();
    await expect(page.getByText('Ročni način: spremljajo se samo vneseni roki drugih usposabljanj.', { exact: false }).first()).toBeVisible();
    await expect.poll(async () => (await (await page.request.get('/api/v1/staff/settings')).json()).dueMode).toBe('manual');
    const member = await (await page.request.get(`/api/v1/staff/${person.personId}`)).json();
    expect(member.due).toEqual([expect.objectContaining({ kind: 'other_training', state: 'due' })]);
    await page.goto('/app/export');
    const include = page.getByRole('checkbox', { name: 'Druga usposabljanja v PDF (osebni podatki)' });
    await expect(include).not.toBeChecked();
    await include.check();
    const pdf = page.waitForResponse((r) => r.url().endsWith('/exports/inspection.pdf') && r.request().method() === 'POST');
    await page.getByRole('button', { name: 'Ustvari PDF za inšpekcijo' }).click();
    const response = await pdf;
    expect(response.status()).toBe(200);
    expect(response.request().postDataJSON()).toMatchObject({ includeStaffTraining: true, language: 'sl' });
  } finally {
    await page.request.patch('/api/v1/staff/settings', { data: { dueMode: previous.dueMode } });
    await page.request.put('/api/v1/language', { data: { language: 'de' } });
  }
});
