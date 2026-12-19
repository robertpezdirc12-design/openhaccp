import { FLOW_SUGGESTIONS, type FlowSuggestion } from '../../../../shared/haccp/concept.ts';

export const suggestedSteps = FLOW_SUGGESTIONS;
export type SuggestedStep = FlowSuggestion;

/** Exact-name check only; this cannot infer equivalent names, languages or distinct hazards. */
export function missingSuggestions(selected: readonly SuggestedStep[], existingNames: readonly string[], name: (key: SuggestedStep) => string): SuggestedStep[] {
  const normalized = new Set(existingNames.map((s) => s.trim().toLocaleLowerCase()));
  return suggestedSteps.filter((key) => selected.includes(key) && !normalized.has(name(key).trim().toLocaleLowerCase()));
}
