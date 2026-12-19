import { expect, test } from '@playwright/test';
import { signIn } from './helpers.ts';

test('committed erasure with an unsaved journal warns on both privacy screens', async ({ page }) => {
  await signIn(page);
  await page.request.put('/api/v1/language', { data: { language: 'de' } });
  // Simulate the API's committed-but-journal-failed outcome without breaking the shared server filesystem.
  await page.route('**/api/v1/persons/*/anonymise', async (route) => {
    await route.fulfill({ json: { consents: [], legalHoldReason: null, anonymisedAt: new Date().toISOString(), blockers: [], journalWarning: true } });
  });
  await page.goto('/app/personen');
  await page.getByRole('button', { name: 'Neue Person' }).click();
  const create = page.getByRole('dialog', { name: 'Neue Person' });
  await create.getByLabel('Vorname').fill('Journal');
  await create.getByLabel('Nachname').fill('Warnung');
  await create.getByRole('button', { name: 'Anlegen' }).click();
  const sheet = page.getByRole('dialog', { name: 'Warnung, Journal' });
  await sheet.getByRole('tab', { name: 'Datenschutz' }).click();
  await sheet.getByRole('button', { name: 'Anonymisieren …' }).click();
  await sheet.getByRole('button', { name: 'Endgültig anonymisieren' }).click();
  await expect(sheet.getByText(/Löschprotokoll konnte nicht sicher gespeichert werden/)).toBeVisible();

  await page.route('**/api/v1/privacy/review', async (route) => {
    await route.fulfill({ json: { eraseAfterMonths: 24, items: [{ personId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', name: 'Archivierte Person', since: '2020-01-01', blockers: [] }] } });
  });
  await page.goto('/app/einstellungen/datenschutz');
  await page.getByRole('button', { name: 'Archivierte Person anonymisieren' }).click();
  await expect(page.getByRole('alert')).toContainText('Löschprotokoll konnte nicht sicher gespeichert werden');
  await expect(page.locator('.alert-ok')).toContainText('Archivierte Person anonymisiert');
});
