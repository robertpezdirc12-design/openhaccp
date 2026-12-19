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
    await review.getByText('Kaj še vneseš sam', { exact: true }).click();
    await expect(review).toContainText('To so delovni napotki');
    await expect(review).toContainText('kontrole na zahtevo ne ustvarijo opomnikov');
    await expect(review.getByRole('link', { name: 'Odpri HACCP načrt', exact: true }).first()).toHaveAttribute('href', '/app/haccp-konzept');
    await review.getByText('Skupna slovenska osnova za gostinske obrate').click();
    await expect(review).toContainText('Skupna zakonodaja ne pomeni enakih postopkov');
    await expect(review.getByRole('link', { name: 'UVHVVR', exact: true })).toHaveAttribute('href', /gov\.si/);
    await expect(review.getByRole('link', { name: 'Čiščenje in razkuževanje', exact: true })).toBeVisible();
    await expect(review).toContainText('Aplikacija obvestil ne pošilja');
    await review.getByText('Preveri predloge', { exact: false }).click();
    await expect(review).toContainText('Na zahtevo; brez samodejnega roka');
    await expect(review).toContainText('Temperaturna polja brez samodejne meje');
    await review.getByRole('link', { name: 'Pregled hladnega shranjevanja' }).click();
    await expect(page).toHaveURL(/\/plan\/vorlagen\//);
  } finally {
    await page.request.put('/api/v1/language', { data: { language: 'de' } });
  }
});
