import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import type { ConceptOverview } from '../../../../shared/haccp/concept.ts';
import type { HaccpSettings, SlTemplateReview, Template } from '../../../../shared/haccp/plan.ts';
import { useText } from '../../../lang/index.ts';
import { api } from '../../../lib/api.ts';
import { UniversalBasics } from '../slovenia/UniversalBasics.tsx';

/** Factual prompts, not a compliance or food-safety assessment. */
export function SlovenianReview({ templates, canReadConcept }: { templates: Template[]; canReadConcept: boolean }) {
  const tx = useText();
  const review = useQuery({ queryKey: ['plan', 'sl-starter-review'], queryFn: () => api<SlTemplateReview>('/plan/sl-starter-review') });
  const settings = useQuery({ queryKey: ['plan', 'settings'], queryFn: () => api<HaccpSettings>('/plan/settings') });
  const concept = useQuery({ queryKey: ['concept'], queryFn: () => api<ConceptOverview>('/haccp/concept'), enabled: canReadConcept });
  const items = templates.filter((t) => t.packKey === 'sl_restaurant' && !t.archivedAt);
  const flagged = items.map((template) => ({ template, detail: review.data?.find((r) => r.id === template.id) }))
    .filter(({ template, detail }) => !template.active || template.schedule.kind === 'on_demand' || detail?.missingDefinition || (detail?.manualTemperatureFields ?? 0) > 0);
  return (
    <section className="sl-review" aria-labelledby="sl-review-heading">
      <h2 id="sl-review-heading">{tx('haccp.slReview.title')}</h2>
      <p>{tx('haccp.slReview.intro')}</p>
      <p>{tx('haccp.slReview.customize')}</p>
      <UniversalBasics templates={templates} />
      <details>
        <summary>{tx('haccp.slReview.selfTitle')}</summary>
        <p>{tx('haccp.slReview.selfIntro')}</p>
        <ol>
          <li>{tx('haccp.slReview.selfScope')}</li>
          <li>{tx('haccp.slReview.selfFlow')}</li>
          <li>{tx('haccp.slReview.selfTemplates')}</li>
          <li>{tx('haccp.slReview.selfEvent')}</li>
          <li>{tx('haccp.slReview.selfPeople')}</li>
        </ol>
        {canReadConcept && <p><Link to="/haccp-konzept">{tx('haccp.slReview.conceptLink')}</Link></p>}
      </details>

      {canReadConcept && concept.data && !concept.data.current && <p><Link to="/haccp-konzept">{tx('haccp.slReview.noConcept')} {tx('haccp.slReview.conceptLink')}</Link></p>}
      {settings.data && !settings.data.allergenJurisdiction && <p><Link to="/plan/einstellungen">{tx('haccp.slReview.noCountry')} {tx('haccp.slReview.countryLink')}</Link></p>}
      {(review.isError || settings.isError || (canReadConcept && concept.isError)) && <p role="alert">{tx('haccp.slReview.error')}</p>}
      <p>{tx('haccp.slReview.hint')}</p>
      {flagged.length > 0 && <details>
        <summary>{tx('haccp.slReview.templates')} ({flagged.length})</summary>
        <ul>{flagged.map(({ template, detail }) => <li key={template.id}>
          <Link to={`/plan/vorlagen/${template.id}`}>{template.displayName ?? template.name}</Link>
          {' — '}{[!template.active ? tx('haccp.slReview.paused') : null, template.schedule.kind === 'on_demand' ? tx('haccp.slReview.onDemand') : null, detail?.missingDefinition ? tx('haccp.slReview.unreadable') : null, detail?.manualTemperatureFields ? tx('haccp.slReview.manualTemps', { n: detail.manualTemperatureFields }) : null].filter(Boolean).join(' · ')}
        </li>)}</ul>
      </details>}
    </section>
  );
}
