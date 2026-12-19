-- A worklist of process suggestions, not a released concept or hazard assessment.
create table haccp_concept_flow_selection (
  concept_version_id uuid primary key references haccp_concept_version(id) on delete cascade,
  selected text[] not null default '{}',
  revision integer not null default 0 check (revision >= 0)
);
