import { Link } from 'react-router';
import { SLOVENIAN_CATERING_BASICS } from '../../../../shared/haccp/slovenian-basics.ts';
import type { Template } from '../../../../shared/haccp/plan.ts';
import { useText } from '../../../lang/index.ts';

/** One common reference for Slovenian food businesses; never a checklist or compliance assessment. */
export function UniversalBasics({ templates }: { templates?: Template[] }) {
  const tx = useText();
  return (
    <details className="sl-basics">
      <summary>{tx('haccp.slBasics.title')}</summary>
      <p>{tx('haccp.slBasics.intro')}</p>
      <ul>
        {SLOVENIAN_CATERING_BASICS.map((item) => {
          const related = templates?.filter((t) => t.packKey === 'sl_restaurant' && !t.archivedAt && (item.templateKeys as readonly string[]).includes(t.key)) ?? [];
          return (
            <li key={item.key}>
              <strong>{tx(`haccp.slBasics.${item.key}.title`)}</strong> — {tx(`haccp.slBasics.${item.key}.text`)}{' '}
              {item.sources.map((source, i) => <span key={source.url}>{i > 0 && ' · '}<a href={source.url} target="_blank" rel="noreferrer">{source.label}</a></span>)}
              {related.length > 0 && <p>{tx('haccp.slBasics.related')} {related.map((t, i) => <span key={t.id}>{i > 0 && ' · '}<Link to={`/plan/vorlagen/${t.id}`}>{t.displayName ?? t.name}</Link></span>)}</p>}
            </li>
          );
        })}
      </ul>
      <p>{tx('haccp.slBasics.conditional')}</p>
      <p>{tx('haccp.slBasics.disclaimer')}</p>
    </details>
  );
}
