import type { Evaluation, TemplateDefinition } from '../../shared/haccp/fields.ts';
import { formatMinutes, formatTemp, formatNumber } from '../../shared/haccp/format.ts';
import { applyTexts } from '../../shared/haccp/i18n.ts';
import type { UiLang } from '../../shared/lang.ts';
import { nameFor, textsFor } from './forms.ts';

/** "Kühlschrank 1: 9,1 °C über 7,0 °C" — what was wrong, for lists and the PDF. */
export function deviationSummary(where: string, def: TemplateDefinition, ev: Evaluation) {
  const parts = ev.checks
    .filter((c) => !c.ok)
    .map((c) => {
      const f = def.fields.find((x) => x.key === c.field);
      const fmt = (v: number) => (c.unit === '°C' ? formatTemp(v) : formatNumber(v, c.unit));
      if (c.rule === 'max_duration' && typeof c.value === 'number') return `${c.label} ${formatMinutes(c.value)} statt höchstens ${formatMinutes(c.max!)}`;
      if (typeof c.value === 'number' && c.max !== null && c.value > c.max) return `${fmt(c.value)} über ${fmt(c.max)}`;
      if (typeof c.value === 'number' && c.min !== null && c.value < c.min) return `${fmt(c.value)} unter ${fmt(c.min)}`;
      if (typeof c.value === 'boolean') return `${f?.label ?? c.label}: ${c.value ? 'Ja' : 'Nein'}`;
      return `${f?.label ?? c.label}: ${String(c.value)}`;
    });
  return `${where}: ${parts.join('; ')}`.slice(0, 300);
}

/** Translate only an unmodified, reproducible generated summary; never guess at edited text. */
export function summaryFor(summary: string, template: { key: string; name: string; pack_key: string | null }, equipmentName: string | null, definition: TemplateDefinition, evaluation: Evaluation, lang: UiLang): string {
  if (lang !== 'sl') return summary;
  const where = equipmentName ?? template.name;
  if (summary !== deviationSummary(where, definition, evaluation)) return summary;
  const translated = applyTexts(definition, textsFor(template, definition, 'sl'));
  const place = equipmentName ?? nameFor(template, 'sl');
  const parts = evaluation.checks.filter((c) => !c.ok).map((c) => {
    const field = translated.fields.find((f) => f.key === c.field);
    const fmt = (v: number) => c.unit === '°C' ? formatTemp(v, 'sl') : formatNumber(v, c.unit, 1, 'sl');
    if (c.rule === 'max_duration' && typeof c.value === 'number') return `${c.label} ${formatMinutes(c.value, 'sl')} namesto največ ${formatMinutes(c.max!, 'sl')}`;
    if (typeof c.value === 'number' && c.max !== null && c.value > c.max) return `${fmt(c.value)} nad ${fmt(c.max)}`;
    if (typeof c.value === 'number' && c.min !== null && c.value < c.min) return `${fmt(c.value)} pod ${fmt(c.min)}`;
    const label = field?.label ?? c.label;
    if (typeof c.value === 'boolean') return `${label}: ${c.value ? 'Da' : 'Ne'}`;
    return `${label}: ${String(c.value)}`;
  });
  return `${place}: ${parts.join('; ')}`.slice(0, 300);
}
