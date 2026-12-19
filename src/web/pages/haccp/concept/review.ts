/** Advisory prompts only: neither a legal assessment nor a release validator. */
export interface ReviewStep {
  processStep: string;
  hazard: string;
  hazardKind: string;
  controlMeasure: string;
  monitoring: string;
  correctiveAction: string;
  verification: string;
  responsible: string;
  classification: string;
  criticalLimit: string;
}
export type ReviewIssue = { kind: 'scope' | 'steps' } | { kind: 'processStep' | 'hazard' | 'hazardKind' | 'classification' | 'controlMeasure' | 'monitoring' | 'correctiveAction' | 'verification' | 'responsible' | 'criticalLimit'; index: number };

export function reviewConcept(scope: string, steps: ReviewStep[]): ReviewIssue[] {
  const issues: ReviewIssue[] = [];
  if (!scope.trim()) issues.push({ kind: 'scope' });
  if (!steps.length) issues.push({ kind: 'steps' });
  steps.forEach((step, index) => {
    if (!step.processStep.trim()) issues.push({ kind: 'processStep', index });
    if (!step.classification) issues.push({ kind: 'classification', index });
    if (!step.hazardKind) issues.push({ kind: 'hazardKind', index });
    if (!step.hazard.trim()) issues.push({ kind: 'hazard', index });
    if (!step.controlMeasure.trim()) issues.push({ kind: 'controlMeasure', index });
    if (!step.monitoring.trim()) issues.push({ kind: 'monitoring', index });
    if (!step.correctiveAction.trim()) issues.push({ kind: 'correctiveAction', index });
    if (!step.verification.trim()) issues.push({ kind: 'verification', index });
    if (!step.responsible.trim()) issues.push({ kind: 'responsible', index });
    if (step.classification === 'CCP' && !step.criticalLimit.trim()) issues.push({ kind: 'criticalLimit', index });
  });
  return issues;
}
