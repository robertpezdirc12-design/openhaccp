import { describe, expect, it } from 'vitest';
import { reviewConcept } from '../src/web/pages/haccp/concept/review.ts';

describe('concept review prompts', () => {
  it('prompts for the scope and steps, including whitespace-only text', () => {
    expect(reviewConcept('  ', [])).toEqual([{ kind: 'scope' }, { kind: 'steps' }]);
  });

  it('points to missing information for each step without asserting compliance', () => {
    const step = { processStep: 'Prejem', hazard: 'Rast mikroorganizmov', hazardKind: 'biological', controlMeasure: 'Sprejem po načrtu', classification: 'PRP', criticalLimit: '', monitoring: '', correctiveAction: ' ', verification: '', responsible: '' };
    expect(reviewConcept('Obrat', [step, { ...step, classification: 'CCP' }])).toEqual([
      ...[0, 1].flatMap((index) => [
        { kind: 'monitoring', index }, { kind: 'correctiveAction', index }, { kind: 'verification', index }, { kind: 'responsible', index },
        ...(index === 1 ? [{ kind: 'criticalLimit', index }] : []),
      ]),
    ]);
    expect(reviewConcept('Obrat', [{ ...step, processStep: '', hazard: '', controlMeasure: '' }])).toEqual(expect.arrayContaining([{ kind: 'processStep', index: 0 }, { kind: 'hazard', index: 0 }, { kind: 'controlMeasure', index: 0 }]));
    expect(reviewConcept('Obrat', [{ ...step, hazardKind: '', classification: '' }])).toEqual(expect.arrayContaining([{ kind: 'hazardKind', index: 0 }, { kind: 'classification', index: 0 }]));
    expect(reviewConcept('Obrat', [{ ...step, monitoring: 'Meritev', correctiveAction: 'Izločitev', verification: 'Pregled', responsible: 'Vodja' }])).toEqual([]);
  });
});
