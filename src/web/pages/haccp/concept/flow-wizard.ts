/** Process labels are suggestions, not an assessment of hazards or applicability. */
export const suggestedSteps = ['goods', 'storage', 'thaw', 'preparation', 'cooking', 'cooling', 'reheat', 'hot', 'service', 'transport', 'return', 'cleaning'] as const;
export type SuggestedStep = typeof suggestedSteps[number];

/** Exact-name check only; this cannot infer equivalent names, languages or distinct hazards. */
export function missingSuggestions(selected: readonly SuggestedStep[], existingNames: readonly string[], name: (key: SuggestedStep) => string): SuggestedStep[] {
  const normalized = new Set(existingNames.map((s) => s.trim().toLocaleLowerCase()));
  return suggestedSteps.filter((key) => selected.includes(key) && !normalized.has(name(key).trim().toLocaleLowerCase()));
}
