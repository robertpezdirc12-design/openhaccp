import { useState } from 'react';
import { useText } from '../../../lang/index.ts';
import { missingSuggestions, suggestedSteps, type SuggestedStep } from './flow-wizard.ts';

/** Interactive selection stays in the browser until the user explicitly adds names to the draft. */
export function FlowWizard({ existing, onAdd }: { existing: string[]; onAdd: (names: string[]) => void }) {
  const tx = useText();
  const [stage, setStage] = useState<'closed' | 'choose' | 'review'>('closed');
  const [selected, setSelected] = useState<SuggestedStep[]>([]);
  const name = (key: SuggestedStep) => tx(`haccp.cc.flow.${key}`);
  const missing = missingSuggestions(selected, existing, name);
  const remaining = Math.max(0, 200 - existing.length);
  const close = () => { setStage('closed'); setSelected([]); };
  return (
    <section className="cc-wizard" aria-labelledby="cc-wizard-title">
      <h2 id="cc-wizard-title">{tx('haccp.cc.wizard.title')}</h2>
      <p>{tx('haccp.cc.wizard.intro')}</p>
      {stage === 'closed' ? <button type="button" className="btn" onClick={() => setStage('choose')}>{tx('haccp.cc.wizard.start')}</button> : stage === 'choose' ? (
        <>
          <fieldset className="cc-wizard-options">
            <legend>{tx('haccp.cc.wizard.choose')}</legend>
            {suggestedSteps.map((key) => {
              const exists = missingSuggestions([key], existing, name).length === 0;
              return <label key={key} className="check"><input type="checkbox" checked={selected.includes(key)} disabled={exists} onChange={(e) => setSelected((old) => e.target.checked ? [...old, key] : old.filter((x) => x !== key))} /> {name(key)}{exists && ` — ${tx('haccp.cc.wizard.exists')}`}</label>;
            })}
          </fieldset>
          <p className="hint">{tx('haccp.cc.wizard.existingHint')}</p>
          <div className="actions-row">
            <button type="button" className="btn btn-primary" disabled={!missing.length} onClick={() => setStage('review')}>{tx('haccp.cc.wizard.next')}</button>
            <button type="button" className="btn btn-ghost" onClick={close}>{tx('haccp.common.cancel')}</button>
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
            <button type="button" className="btn btn-ghost" onClick={close}>{tx('haccp.common.cancel')}</button>
          </div>
        </div>
      )}
    </section>
  );
}
