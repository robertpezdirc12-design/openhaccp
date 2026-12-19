import PDFDocument from 'pdfkit';
import { BRAND } from '../../shared/brand.ts';
import { formatDate } from '../../shared/dates.ts';
import type { Dish } from '../../shared/haccp/allergens.ts';
import { ALLERGEN, ALLERGENS } from '../../shared/haccp/labels.ts';
import type { UiLang } from '../../shared/lang.ts';
import { labelIn, textsIn } from '../haccp-export/lang.ts';
import { demoWatermark, face, PDF_COLOURS as C, registerBrandFonts } from './brand.ts';

type CurrentDish = Dish & { current: NonNullable<Dish['current']> };
export interface GuestAllergenDoc { org: string; asOf: string; dishes: CurrentDish[]; lang: UiLang; demo?: boolean }

/** Full names rather than unexplained abbreviations. The caller must reject dishes without a current version. */
export function guestAllergenRows(dishes: CurrentDish[], lang: UiLang) {
  return dishes.map((dish) => ({
    name: dish.name,
    category: dish.category,
    allergens: ALLERGENS.filter((key) => dish.current.allergens[key]?.contains).map((key) => labelIn(lang, 'allergen', ALLERGEN, key)),
  }));
}

/** A printout to accompany an offer, not a replacement for checking the actual presentation and local rules. */
export function renderGuestAllergens(d: GuestAllergenDoc): Promise<Buffer> {
  const t = textsIn(d.lang);
  const doc = new PDFDocument({ size: 'A4', bufferPages: true, margins: { top: 44, bottom: 55, left: 45, right: 45 }, info: { Title: t('allergen.guest.title'), Author: d.org, Creator: BRAND.name } });
  registerBrandFonts(doc);
  const chunks: Buffer[] = [];
  doc.on('data', (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((resolve) => doc.on('end', () => resolve(Buffer.concat(chunks))));
  const left = doc.page.margins.left;
  const width = doc.page.width - left - doc.page.margins.right;
  const title = t('allergen.guest.title');
  face(doc, 'bold', title).fontSize(22).fillColor(C.ink).text(title);
  face(doc, 'text', d.org).fontSize(12).text(d.org);
  const date = t('allergen.guest.date', { date: formatDate(d.asOf) });
  face(doc, 'text', date).fontSize(10).fillColor(C.muted).text(date).moveDown(0.8);
  const note = t('allergen.guest.note');
  face(doc, 'text', note).fontSize(10).fillColor(C.ink).text(note).moveDown(1);
  const rows = guestAllergenRows(d.dishes, d.lang);
  if (!rows.length) face(doc, 'text', t('allergen.guest.empty')).fontSize(11).text(t('allergen.guest.empty'));
  for (const row of rows) {
    const heading = row.category ? `${row.name} · ${row.category}` : row.name;
    const allergens = row.allergens.length ? t('allergen.guest.contains', { allergens: row.allergens.join(', ') }) : t('allergen.guest.none');
    const headingHeight = face(doc, 'bold', heading).fontSize(13).heightOfString(heading, { width });
    const allergensHeight = face(doc, 'text', allergens).fontSize(11).heightOfString(allergens, { width });
    if (doc.y + headingHeight + allergensHeight + 15 > doc.page.height - doc.page.margins.bottom) doc.addPage();
    face(doc, 'bold', heading).fontSize(13).fillColor(C.ink).text(heading, left, doc.y, { width });
    face(doc, 'text', allergens).fontSize(11).text(allergens, left, doc.y + 2, { width });
    doc.moveDown(0.8);
  }
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    doc.page.margins.bottom = 0;
    if (d.demo) demoWatermark(doc);
    const footer = `${d.org} · ${date}`;
    face(doc, 'text', footer).fontSize(8).fillColor(C.muted).text(footer, left, doc.page.height - 29, { width: width * 0.75, lineBreak: false, ellipsis: true });
    const page = t('pdf.page', { n: i + 1, total: range.count });
    face(doc, 'text', page).text(page, left + width * 0.75, doc.page.height - 29, { width: width * 0.25, align: 'right', lineBreak: false });
  }
  doc.end();
  return done;
}
