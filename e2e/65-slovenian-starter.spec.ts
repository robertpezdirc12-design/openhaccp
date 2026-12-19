import { expect, test } from '@playwright/test';
import { signIn } from './helpers.ts';

test('Slovenian accommodation guide and starter remain separate and resumable', async ({ page }) => {
  test.setTimeout(90_000);
  page.setDefaultTimeout(5_000);
  await signIn(page);
  expect((await page.request.put('/api/v1/language', { data: { language: 'sl' } })).ok()).toBe(true);
  try {
    // No records are removed: a previous pack is deliberately preserved by the install.
    await page.goto('/app/einrichtung');
    await expect(page.locator('.onb-step')).toBeVisible();
    // Start at the business step even when earlier specs completed onboarding.
    const back = page.getByRole('button', { name: 'Nazaj', exact: true });
    if (await back.isVisible()) await back.click();
    if (await back.isVisible()) await back.click();
    await page.getByText('Kamp ali apartma: preveri ponudbo živil').click();
    await expect(page.getByText(/Odgovori na spodnji vprašanji/)).toBeVisible();
    await page.getByLabel(/Ponujam zajtrk/).check();
    await page.getByLabel(/zunanji izvajalec/).check();
    await expect(page.getByText(/Odgovornosti pisno uskladi/)).toBeVisible();
    await page.getByLabel(/^Restavracija/).check();
    await page.getByLabel(/Uporabi slovenski začetni osnutek/).check();
    await page.getByRole('button', { name: 'Naprej na naprave' }).click();
    await page.getByRole('button', { name: 'Ustvari načrt' }).click();
    await expect(page.getByText('Paket nameščen.')).toBeVisible();
    await page.getByRole('button', { name: 'Naprej na dneve zaprtja' }).click();
    await page.reload();
    expect((await (await page.request.get('/api/v1/onboarding')).json()).lastPackKey).toBe('sl_restaurant');
    await page.getByRole('button', { name: 'Nazaj', exact: true }).click();
    // The Slovenian starter does not suggest German equipment profiles on resume.
    await expect(page.getByRole('button', { name: 'Ustvari načrt' })).toBeVisible();
    await expect(page.locator('.onb-units li')).toHaveCount(0);
    await page.getByRole('button', { name: 'Nazaj', exact: true }).click();
    await page.getByText('Kamp ali apartma: preveri ponudbo živil').click();
    const finish = page.getByRole('button', { name: 'Zaključi nastavitev brez živilskega paketa' });
    await expect(finish).toBeDisabled();
    await page.getByLabel(/Potrjujem, da za zdaj sam ne ponujam/).check();
    await expect(finish).toBeEnabled();
    await finish.click();
    await expect(page).toHaveURL(/\/app\/?$/);
    expect((await (await page.request.get('/api/v1/onboarding')).json()).lastPackKey).toBe('sl_accommodation');
  } finally {
    await page.request.put('/api/v1/language', { data: { language: 'de' } });
  }
});
