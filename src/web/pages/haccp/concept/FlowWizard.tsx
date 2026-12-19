import { useEffect, useState } from 'react';
import type { ConceptFlowSelection } from '../../../../shared/haccp/concept.ts';
import { api, ApiError } from '../../../lib/api.ts';
import { useText } from '../../../lang/index.ts';
import { missingSuggestions, suggestedSteps, type SuggestedStep } from './flow-wizard.ts';

/** The saved selection is a separate worklist, not a saved concept step. */
export function FlowWizard({ draftId, existing, onAdd }: { draftId: string; existing: string[]; onAdd: (names: string[]) => void }) {
  const tx = useText();
  const [stage, setStage] = useState<'closed' | 'choose' | 'review'>('closed');
  const [selected, setSelected] = useState<SuggestedStep[]>([]);
  const [saved, setSaved] = useState<ConceptFlowSelection | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    let active = true;
    api<ConceptFlowSelection>('/haccp/concept/draft/flow-selection').then((result) => {
      if (!active) return;
      if (result.draftId !== draftId) { setError('changed'); return; }
      setSaved(result);
      setSelected(result.selected);
    }).catch(() => { if (active) setError('loadError'); });
    return () => { active = false; };
  }, [draftId]);
  async function saveSelection() {
    if (!saved) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const result = await api<ConceptFlowSelection>('/haccp/concept/draft/flow-selection', { method: 'PUT', body: { draftId, selected, revision: saved.revision } });
      setSaved(result);
      setNotice(tx('haccp.cc.wizard.selectionSaved'));
    } catch (err) {
      setError(err instanceof ApiError && (err.problem.status === 412 || err.problem.status === 409) ? tx('haccp.cc.wizard.changed') : tx('haccp.cc.wizard.saveError'));
    } finally { setBusy(false); }
  }
  const name = (key: SuggestedStep) => tx(`haccp.cc.flow.${key}`);
  const missing = missingSuggestions(selected, existing, name);
  const remaining = Math.max(0, 200 - existing.length);
  const close = () => { setStage('closed'); setSelected(saved?.selected ?? []); setNotice(''); };
  return (
    <section className="cc-wizard" aria-labelledby="cc-wizard-title">
      <h2 id="cc-wizard-title">{tx('haccp.cc.wizard.title')}</h2>
      <p>{tx('haccp.cc.wizard.intro')}</p>
      <p className="hint">{tx('haccp.cc.wizard.worklistHint')}</p>
      {error && <p className="alert alert-error" role="alert">{error === 'changed' ? tx('haccp.cc.wizard.changed') : error === 'loadError' ? tx('haccp.cc.wizard.loadError') : error}</p>}
      {notice && <p className="alert alert-ok" role="status">{notice}</p>}
      {stage === 'closed' ? <button type="button" className="btn" disabled={!saved} onClick={() => setStage('choose')}>{tx('haccp.cc.wizard.start')}</button> : stage === 'choose' ? (
        <>
          <fieldset className="cc-wizard-options">
            <legend>{tx('haccp.cc.wizard.choose')}</legend>
            {suggestedSteps.map((key) => {
              const exists = missingSuggestions([key], existing, name).length === 0;
              return <label key={key} className="check"><input type="checkbox" checked={selected.includes(key)} disabled={busy || (exists && !selected.includes(key))} onChange={(e) => { setNotice(''); setSelected((old) => e.target.checked ? [...old, key] : old.filter((x) => x !== key)); }} /> {name(key)}{exists && ` — ${tx('haccp.cc.wizard.exists')}`}</label>;
            })}
          </fieldset>
          <p className="hint">{tx('haccp.cc.wizard.existingHint')}</p>
          <div className="actions-row">
            <button type="button" className="btn" disabled={busy || !saved} onClick={() => void saveSelection()}>{tx('haccp.cc.wizard.saveSelection')}</button>
            <button type="button" className="btn btn-primary" disabled={!missing.length || busy} onClick={() => setStage('review')}>{tx('haccp.cc.wizard.next')}</button>
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={close}>{tx('haccp.common.cancel')}</button>
          </div>
        </>
      ) : (
        <div aria-live="polite">
          <h3>{tx('haccp.cc.wizard.review')}</h3>
          <ul>{missing.map((key) => <li key={key}>{name(key)}</li>)}</ul>
          <p>{tx('haccp.cc.wizard.unsaved')}</p>
          <p>{tx('haccp.cc.wizard.guidance')}</p>
          {missing.length > remaining && <p className="alert alert-warn">{tx('haccp.cc.wizard.limit', { n: remaining })}</p>}
          <div className="actions-row">
            <button type="button" className="btn btn-primary" disabled={!missing.length || missing.length > remaining} onClick={() => { onAdd(missing.map(name)); close(); }}>{tx('haccp.cc.wizard.add')}</button>
            <button type="button" className="btn" onClick={() => setStage('choose')}>{tx('haccp.cc.wizard.back')}</button>
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={close}>{tx('haccp.common.cancel')}</button>
          </div>
        </div>
      )}
    </section>
  );
}
