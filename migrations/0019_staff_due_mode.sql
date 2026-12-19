-- Preserve the existing German model unless explicitly changed by an authorised operator.
alter table haccp_settings add column staff_due_mode text not null default 'german'
  check (staff_due_mode in ('german', 'manual'));
