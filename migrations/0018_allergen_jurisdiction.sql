-- Jurisdiction is an explicit operator choice, never inferred from interface language or pack.
-- Existing installations remain unset until the operator chooses; no existing settings are deleted.
alter table haccp_settings add column allergen_jurisdiction text
  check (allergen_jurisdiction in ('DE', 'SI'));
