import { expect, test } from '@playwright/test';
import { signIn } from './helpers.ts';

test('Slovenian setup is an explicit choice in English and survives going back', async ({ page }) => {
  test.setTimeout(90_000);
  page.setDefaultTimeout(5_000);
  await signIn(page);
  await page.request.put('/api/v1/language', { data: { language: 'en' } });
  try {
    // Exercise the initial loading state: isVisible() does not wait for onboarding data.
    let delayed = false;
    await page.route('**/api/v1/onboarding', async (route) => {
      if (!delayed && route.request().method() === 'GET') {
        delayed = true;
        await new Promise((resolve) => setTimeout(resolve, 1200));
      }
      await route.continue();
    });
    await page.goto('/app/einrichtung');
    await expect(page.getByRole('list', { name: 'Steps' })).toBeVisible();
    const back = page.getByRole('button', { name: 'Back', exact: true });
    if (await back.isVisible()) await back.click();
    if (await back.isVisible()) await back.click();
    await expect(page.locator('.onb-type-step')).toBeVisible();
    await page.getByText('Camp or apartment: check your food offering').click();
    await expect(page.getByText('The answers below are informational', { exact: false })).toBeVisible();
    await page.getByLabel('I offer breakfast, drinks or other food').check();
    await expect(page.getByText('For your actual offering', { exact: false })).toBeVisible();
    await page.getByLabel('An external provider supplies food or catering').check();
    await expect(page.getByText('Check who purchases, stores', { exact: false })).toBeVisible();
    await page.getByLabel(/^Restaurant or café/).check();
    const choice = page.getByLabel(/Use the Slovenian restaurant or bar starter draft/);
    if (await choice.isChecked()) await choice.uncheck();
    await expect(choice).not.toBeChecked();
    await choice.check();
    await expect(page.getByText('The draft is in Slovenian', { exact: false })).toBeVisible();
    await page.getByRole('button', { name: 'On to equipment' }).click();
    await expect(page.locator('.onb-units li')).toHaveCount(0);
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(choice).toBeChecked();
    await page.getByRole('button', { name: 'On to equipment' }).click();
    await page.getByRole('button', { name: 'Another unit' }).click();
    const unitName = `SI test fridge ${Date.now()}`;
    await page.getByLabel('Name for Fridge').fill(unitName);
    const install = page.waitForRequest((r) => r.url().endsWith('/packs/sl_restaurant/install') && r.method() === 'POST');
    await page.getByRole('button', { name: 'Create plan' }).click();
    expect((await install).postDataJSON().equipment).toEqual([{ name: unitName, kind: 'fridge' }]);
    await expect(page.getByText('Pack installed.')).toBeVisible();
  } finally {
    await page.request.put('/api/v1/language', { data: { language: 'de' } });
  }
});
