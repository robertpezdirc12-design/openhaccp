import { expect, test } from '@playwright/test';
import { signIn } from './helpers.ts';

test('concept: start a draft, refuse a CCP without limit, release, see the version', async ({ page }) => {
  await signIn(page);
  await page.goto('/app/haccp-konzept');
  // A previous run may have left a concept; start from whatever is there.
  const edit = page.getByRole('link', { name: 'Entwurf bearbeiten' });
  await expect(page.getByRole('button', { name: /Leer beginnen|Konzept ändern/ }).or(edit)).toBeVisible();
  if (await page.getByRole('button', { name: 'Leer beginnen' }).isVisible()) await page.getByRole('button', { name: 'Leer beginnen' }).click();
  else if (await page.getByRole('button', { name: 'Konzept ändern' }).isVisible()) await page.getByRole('button', { name: 'Konzept ändern' }).click();
  else await edit.click();
  await expect(page).toHaveURL(/\/app\/haccp-konzept\/entwurf$/);
  const review = page.getByRole('region', { name: 'Hinweise zur Prüfung des Entwurfs' });
  await expect(review).toContainText('kein Nachweis der Rechtskonformität');

  const suggestions = page.getByRole('region', { name: 'Prozessschritt als Ausgangspunkt' });
  await suggestions.getByLabel('Prozessschritt als Ausgangspunkt').selectOption({ label: 'Wareneingang' });
  await suggestions.getByRole('button', { name: 'Auswahl hinzufügen' }).click();
  const suggested = page.locator('.cc-edit-list > li').last();
  await expect(suggested.getByLabel('Prozessschritt')).toHaveValue('Wareneingang');
  await expect(suggested.getByLabel('Einstufung')).toHaveValue('');
  await expect(suggested.getByLabel('Art der Gefahr')).toHaveValue('');
  await expect(review).toContainText('Einstufung');
  await suggested.getByRole('button', { name: 'Schritt entfernen' }).click();

  await page.getByLabel('Betrieb und Abläufe').fill('Imbiss mit Grill und Fritteuse.');
  await page.getByRole('button', { name: 'Schritt hinzufügen' }).click();
  const step = page.locator('.cc-edit-list > li').last();
  await step.getByLabel('Prozessschritt').fill('Garen');
  await step.getByLabel('Einstufung').selectOption('CCP');
  await expect(review).toContainText('Grenzwert');
  await expect(review).toContainText('Überwachung');
  await step.getByLabel('Gefahr', { exact: true }).fill('Keime überleben im Kern');
  await step.getByLabel('Art der Gefahr').selectOption('biological');
  await step.getByLabel('Lenkungsmaßnahme').fill('Durchgaren');
  await step.getByLabel('Überwachung').fill('Einstichthermometer je Charge');
  await step.getByLabel('Korrekturmaßnahme').fill('Weitergaren');
  await page.getByRole('button', { name: 'Speichern', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Entwurf speichern und freigeben' })).toContainText('Grenzwert');

  await step.getByLabel('Grenzwert').fill('Kern mindestens 72 °C für 2 Minuten');
  await expect(review.getByRole('button', { name: new RegExp(`Schritt ${await step.locator('span.cc-num').textContent()}:.*Grenzwert`) })).toHaveCount(0);
  await page.getByRole('button', { name: 'Speichern', exact: true }).click();
  await expect(page.getByText('Entwurf gespeichert.')).toBeVisible();
  await page.getByRole('button', { name: 'Freigeben …' }).click();
  await expect(page.getByRole('dialog')).toContainText('kein Nachweis der Rechtskonformität');
  await page.getByRole('dialog').getByRole('button', { name: 'Freigeben' }).click();

  await expect(page).toHaveURL(/\/app\/haccp-konzept$/);
  await expect(page.getByText(/gültig ab/).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Garen' }).first()).toBeVisible();
  await expect(page.getByRole('table')).toContainText('Gültig');
});
