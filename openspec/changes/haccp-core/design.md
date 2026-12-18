# Design: haccp-core

## Context

Ogrodje (Fastify 5 + zod, Kysely na PostgreSQL 18, React 19) že omogoča več organizacij (`organization_id` v vsaki vrstici), pravice modulov (`src/server/policy.ts`), revizijski dnevnik samo z dodajanjem v isti transakciji (`src/server/audit.ts`), osebe z izvozom po členu 15 in anonimizacijo (`src/server/routes/privacy.ts`, `src/server/gdpr/service.ts`), datoteke, naslovljene po vsebini (`src/server/files/store.ts`), izrisovalnik pdfkit (`src/server/pdf/letter.ts`), opravila in urno vzdrževanje (`src/server/index.ts`). Sprememba ga pretvori v OpenHACCP. Raziskovalna podlaga je `openhaccp-research/dossier.json` (19 zahtevanih evidenc, omejitve, viri, avtorske pasti). Arhitekturne odločitve koordinatorja AD1–AD18 so določene; ta dokument jih podrobneje razčleni.

Cilji: en splošen mehanizem kontrol, ki zahtevane evidence izrazi kot predloge; zaznavanje posegov, ki mu pregledovalec lahko zaupa; hitrejši vnos kot na papirju; načrt področij za sedem vzporednih pomočnikov brez urejanja istih datotek.

Ni cilj (naslednja sprememba `haccp-field`): PWA za vnos brez povezave s čakalno vrsto sinhronizacije, dodatni jeziki vnosa, e-poštni opomniki in dnevno poročilo, sprejem senzorjev, več lokacij na organizacijo, odobreni obrati (Uredba 853/2004), označevanje aditivov in brisanje evidenc po poteku hrambe.

### Pokritost 19 zahtevanih evidenc

| Evidenca iz dosjeja | Mesto |
|---|---|
| Koncept HACCP | `haccp_concept_version` + `haccp_concept_step` |
| Evidenca hlajenja in zamrzovanja | predlogi `chill`, `freeze` (po napravi, profil omejitev) |
| Prejem blaga | predloga `goods_in` (po potrebi, izbira dobavitelja) + `supplier` |
| Temperatura v sredici | predloga `core_temp` (po potrebi) |
| Ohranjanje toplote | predloga `hot_holding` (večkrat dnevno, `max_duration` 180 min) |
| Ohlajanje | predlogi `cooling` / `cook_chill` (po potrebi, `max_duration` 120 / 90 min) |
| Jedi s surovimi jajci | predloga `raw_egg` (po potrebi, `max_duration` 120 min) |
| Načrt čiščenja in potrditev | predloge kategorije `cleaning` (načrt je množica predlog) |
| Spremljanje škodljivcev | predloga `pests` (privzeto tedensko, nastavljivo) |
| Olje za cvrtje | predloga `frying_oil` (po cvrtniku) |
| Kalibracija | predloga `calibration` (po sondi, privzeto mesečno, nastavljivo) |
| Usposabljanje LMHV | `staff_record` vrste `lmhv_training` |
| Potrdilo in poučitev IfSG | `staff_record` vrst `ifsg_certificate`, `ifsg_instruction` |
| Evidenca alergenov | `dish` + `dish_version` |
| Korektivni ukrepi | `check_entry.corrective_action` + `deviation` |
| Seznam dobaviteljev | `supplier` |
| Evidenca vzdrževanja | predloga `maintenance` (po potrebi, po napravi) |
| Voda | predlogi `water_tank` (tovornjak s hrano) / `water_supply` |
| Vzorci za hrambo | predloga `retained_sample` (catering) |

## Decisions

### D1 Izpopolnitve določenih odločitev

- **Profili omejitev imajo lastne različice (AD3).** Sprememba profila vstavi novo vrstico `limit_profile` (različica + 1, razlog, revizija `limit_profile.changed`); neposredna sprememba omejitve v predlogi ustvari novo različico predloge. Vsak vnos shrani posnetek omejitve, po kateri je bil ocenjen (`evaluation`), zato se pomen zgodovine ne spremeni. Razlog: en profil uporablja več predlog; različica vsake ob spremembi profila bi dodala šum brez informacij.
- **Zakonski profili lahko postanejo samo strožji.** Profili iz predpisov (Tier-LMHV Anlage 5, TLMV § 2) imajo `loosest_min_c` / `loosest_max_c` enak zakonski vrednosti; API manj stroge vrednosti zavrne. Ohranjanje toplote je prednastavljeno na 65 °C in `loosest_min_c = 60` (stališče BfR); hlajenje 7 °C (BfR) nima meje, a zahteva razlog.
- **oPRP je dovoljen** poleg PRP in CCP v konceptu HACCP (uporablja ga Obvestilo Komisije 2022/C 355/01).
- **Zaklep PIN traja 15 minut** ali do odklepa vodje kuhinje ali lastnika, da izmena ne obstane.
- **Verige popravkov so linearne**: `corrects_entry_id` je enoličen, popravek vedno cilja najnovejši vnos verige in ta je veljaven.
- **Ohlajanje in druge evidence z dvema časoma so en vnos**, shranjen ob koncu z obema časoma; začetek je do takrat lahko osnutek na napravi (localStorage). Brez polovičnih vnosov na strežniku.
- **Danes nadomesti pregled na `/`**; Osebe zapustijo navigacijo (Ekipa je pogled zaposlenih med osebami); Dokumenti ostanejo v vrstici za Izvozom za poročila izvajalcev, varnostne liste in dobavnice.
- **Modul `exports`** vsebuje izvoze za pregled; `reader` (pregledovalec) dobi `exports: read`, kar dovoljuje prenos, ne pa ustvarjanja povezav za pregled.
- **Ključi vgrajenih vlog ostanejo** (`admin`, `staff`, `reader`) in spremenijo se samo imena; `kitchen_lead` in `station` sta nova. Obstoječe pravice in žetoni tako ostanejo veljavni.
- **Vnos zahteva zaposleno osebo.** Osebna prijava vnaša kot oseba, povezana z računom (`app_user.person_id`); računi postaj in žetoni API morajo navesti izvajalca in podati PIN.

### D2 Mehanizem kot navadne funkcije

`src/server/haccp/` vsebuje čiste, enotsko testirane funkcije (`evaluate`, `canonical`, `chain`, `due`) in tanke pomožne funkcije za bazo. Poti jih kličejo; nobeno področje jih ne izvaja znova. Razlog: o pravilih verodostojnosti (omejitve, oznaka poznega vnosa, zgoščena vrednost) je treba odločati natanko na enem mestu. `entries.ts` izvozi `recordEntry(tx, actor, input)`, edino zapisovalno pot za vnose in popravke: določi izvajalca (`performer.ts`, preverjanje PIN), naloži trenutno različico predloge in omejitve, oceni, zavrne odstopanje brez korektivnega ukrepa, izračuna `late`, zaklene verigo, izračuna zgoščeno vrednost, vstavi, označi zapadlost kot opravljeno, ustvari odstopanje (in poveže vnos naknadne kontrole z odstopanjem) ter zabeleži `check.recorded` / `check.corrected` / `deviation.created`. `query.ts` izvozi `entriesInRange()` z veljavnimi vrednostmi (najnovejši v vsaki verigi popravkov), ki jih uporabljajo evidenca, izvoz in povezava za pregled.

## 1. Shema podatkovne baze

Dogovori kot v `migrations/0001_baseline.sql`: `id uuid primary key default uuidv7()`, `organization_id uuid not null references organization(id)` v vsaki tabeli, `created_at timestamptz not null default now()`; spremenljive tabele imajo `updated_at` z `zz_bump_updated_at` (`ov_bump_updated_at`), pravno pomembni dnevi so `date`, temperature so `numeric(5,1)` v bazi in števila z največ eno decimalko v JSON. Nespremenljive tabele uporabljajo `ov_reject_change`. Tipi Kysely sodijo v `src/server/db.ts`.

### Datoteke migracij

| Datoteka | Vsebina |
|---|---|
| `0002_haccp_access.sql` | stolpci zaposlenega pri osebi, `app_user.person_id`, `haccp_settings`, novi `ov_seed_builtin_roles`, preimenovanja in nove vloge za obstoječe organizacije |
| `0003_haccp_plan.sql` | `limit_profile`, `equipment`, `check_template`, `check_template_version`, `check_template_equipment`, `closed_day`, `pack_install` |
| `0004_haccp_record.sql` | `check_due`, `check_entry` (sprožilec samo za dodajanje), `deviation`, FK `check_due.follow_up_of_deviation_id` |
| `0005_haccp_staff_suppliers.sql` | `staff_record`, `supplier` |
| `0006_haccp_allergens_concept.sql` | `dish`, `dish_version`, `haccp_concept_version`, `haccp_concept_step`, sprožilec varovanja koncepta |
| `0007_haccp_export.sql` | `inspector_link` |

### 0002_haccp_access.sql

```sql
alter table person
  add column is_staff boolean not null default false,
  add column staff_active boolean not null default true,
  add column kitchen_role text check (kitchen_role in ('owner','kitchen_lead','cook','service','helper','trainee','driver','other')),
  add column initials text check (initials ~ '^[[:alpha:]][[:alpha:].\- ]{0,5}$'),
  add column preferred_language text check (preferred_language ~ '^[a-z]{2}$'),
  add column employed_from date,
  add column employed_until date check (employed_until is null or employed_from is null or employed_until >= employed_from),
  add column pin_hash text,
  add column pin_set_at timestamptz,
  add column pin_failed smallint not null default 0 check (pin_failed between 0 and 5),
  add column pin_locked_until timestamptz;
create index person_staff_idx on person (organization_id) where is_staff and status = 'active';

alter table app_user add column person_id uuid references person(id);
create unique index app_user_person_key on app_user (person_id) where person_id is not null;

create table haccp_settings (
  organization_id uuid primary key references organization(id),
  business_type text check (business_type in ('restaurant','imbiss','food_truck','bakery','butcher','catering','farm_shop')),
  onboarded_at timestamptz,
  late_grace_minutes smallint not null default 60 check (late_grace_minutes between 5 and 1440),
  ifsg_instruction_months smallint not null default 24 check (ifsg_instruction_months in (12, 24)),
  lmhv_refresh_months smallint check (lmhv_refresh_months between 1 and 60),
  oral_allergen_notice boolean not null default false,
  updated_at timestamptz not null default now()
);
create trigger zz_bump_updated_at before update on haccp_settings for each row execute function ov_bump_updated_at();
```

`ov_seed_builtin_roles(org)` se nadomesti (`create or replace`) s petimi vlogami; v obstoječih organizacijah se vrstice preimenujejo in dodata novi vlogi med `alter table role disable trigger role_builtin_immutable … enable trigger`.
Nova funkcija vstavi tudi vrstico `haccp_settings` (`on conflict do nothing`).

| builtin_key | name | persons | documents | settings | audit | exports | api | checks | plan | deviations | staff | allergens | suppliers | haccp |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| admin | Inhaber:in | write | write | write | read | write | write | write | write | write | write | write | write | write |
| kitchen_lead | Küchenleitung | read | write | none | read | write | none | write | write | write | write | write | write | write |
| staff | Mitarbeiter:in | none | read | none | none | none | none | write | read | read | none | read | read | read |
| station | Station | none | none | none | none | none | none | write | none | none | none | read | none | none |
| reader | Prüfer:in | none | read | none | none | read | none | read | read | read | read | read | read | read |

`communication` ostane modul (koda se ohrani) s pravico `write` samo za skrbnika. `reader` ohrani `restricted_fields {note,birth_date,email,phone}`.

### 0003_haccp_plan.sql

```sql
create table limit_profile (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  key text not null check (key ~ '^[a-z][a-z0-9_]{1,39}$'),
  version integer not null check (version >= 1),
  label text not null check (length(label) between 1 and 80),
  min_c numeric(5,1) check (min_c between -50 and 300),
  max_c numeric(5,1) check (max_c between -50 and 300),
  loosest_min_c numeric(5,1),
  loosest_max_c numeric(5,1),
  legal_basis text not null check (length(legal_basis) between 3 and 300),
  source_url text not null check (source_url ~ '^https://'),
  change_reason text check (length(change_reason) between 3 and 500),
  created_by uuid references app_user(id),
  created_at timestamptz not null default now(),
  check (min_c is not null or max_c is not null),
  check (min_c is null or max_c is null or min_c < max_c),
  check (loosest_min_c is null or min_c is null or min_c >= loosest_min_c),
  check (loosest_max_c is null or max_c is null or max_c <= loosest_max_c),
  check (version = 1 or change_reason is not null),
  unique (organization_id, key, version)
);
create trigger limit_profile_immutable before update or delete on limit_profile for each row execute function ov_reject_change();
-- trenutni profil = najvišja različica za posamezni ključ

create table equipment (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  name text not null check (length(name) between 1 and 80),
  kind text not null check (kind in ('fridge','cold_room','freezer','freezer_cabinet','display_cabinet','hot_holding','oven','fryer','blast_chiller','probe','dishwasher','water_tank','ice_machine','vehicle','other')),
  location text check (length(location) <= 80),
  limit_profile_key text check (limit_profile_key ~ '^[a-z][a-z0-9_]{1,39}$'),
  identifier text check (length(identifier) <= 80),
  note text check (length(note) <= 1000),
  position integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index equipment_name_key on equipment (organization_id, lower(name)) where archived_at is null;
create trigger zz_bump_updated_at before update on equipment for each row execute function ov_bump_updated_at();

create table check_template (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  key text not null check (key ~ '^[a-z][a-z0-9_]{1,59}$'),
  name text not null check (length(name) between 1 and 120),
  category text not null check (category in ('chill','freeze','goods_in','core_temp','hot_holding','cooling','raw_egg','cleaning','pests','frying_oil','calibration','maintenance','water','retained_sample','other')),
  scope text not null check (scope in ('organization','equipment')),
  equipment_kinds text[] not null default '{}',
  schedule jsonb not null,
  current_version integer not null default 1,
  retention_years smallint not null default 2 check (retention_years between 1 and 30),
  position integer not null default 0,
  active boolean not null default true,
  archived_at timestamptz,
  pack_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, key)
);
create trigger zz_bump_updated_at before update on check_template for each row execute function ov_bump_updated_at();

create table check_template_version (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  template_id uuid not null references check_template(id),
  version integer not null check (version >= 1),
  definition jsonb not null,
  change_note text check (length(change_note) between 3 and 500),
  created_by uuid references app_user(id),
  created_at timestamptz not null default now(),
  check (version = 1 or change_note is not null),
  unique (template_id, version)
);
create trigger check_template_version_immutable before update or delete on check_template_version for each row execute function ov_reject_change();

create table check_template_equipment (
  organization_id uuid not null references organization(id),
  template_id uuid not null references check_template(id),
  equipment_id uuid not null references equipment(id),
  created_at timestamptz not null default now(),
  primary key (template_id, equipment_id)
);
create index check_template_equipment_eq_idx on check_template_equipment (equipment_id);

create table closed_day (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  kind text not null check (kind in ('weekly','dates')),
  weekday smallint check (weekday between 1 and 7),          -- ISO: 1 = ponedeljek
  date_from date,
  date_to date,
  reason text check (length(reason) <= 200),
  created_by uuid references app_user(id),
  created_at timestamptz not null default now(),
  check ((kind = 'weekly' and weekday is not null and date_from is null and date_to is null)
      or (kind = 'dates' and weekday is null and date_from is not null and date_to is not null and date_to >= date_from))
);
create unique index closed_day_weekday_key on closed_day (organization_id, weekday) where kind = 'weekly';
create index closed_day_dates_idx on closed_day (organization_id, date_from, date_to) where kind = 'dates';

create table pack_install (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  pack_key text not null,
  pack_version text not null,
  result jsonb not null,          -- {"templates": {"added": n, "kept": n}, "equipment": n, "profiles": n}
  installed_by uuid references app_user(id),
  installed_at timestamptz not null default now()
);
```

### 0004_haccp_record.sql

```sql
create table check_due (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  template_id uuid not null references check_template(id),
  equipment_id uuid references equipment(id),
  due_on date not null,
  slot text not null check (slot = 'day' or slot = 'week' or slot = 'month' or slot ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  window_start timestamptz not null,
  window_end timestamptz not null check (window_end > window_start),
  status text not null default 'open' check (status in ('open','done','missed','skipped')),
  entry_id uuid,                                  -- FK dodan spodaj (check_entry se ustvari pozneje)
  skip_reason text check (length(skip_reason) between 3 and 300),
  resolved_at timestamptz,
  resolved_by uuid references app_user(id),
  follow_up_of_deviation_id uuid,                 -- FK dodan spodaj
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status = 'skipped') = (skip_reason is not null)),
  check (status <> 'done' or entry_id is not null)
);
create unique index check_due_slot_key on check_due (template_id, equipment_id, due_on, slot) nulls not distinct
  where follow_up_of_deviation_id is null;
create index check_due_day_idx on check_due (organization_id, due_on, status);
create index check_due_open_idx on check_due (window_end) where status = 'open';
create trigger zz_bump_updated_at before update on check_due for each row execute function ov_bump_updated_at();

create table check_entry (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  seq bigint not null check (seq >= 1),
  template_id uuid not null references check_template(id),
  template_version_id uuid not null references check_template_version(id),
  equipment_id uuid references equipment(id),
  due_id uuid references check_due(id),
  performed_at timestamptz not null,
  recorded_at timestamptz not null,
  performed_by_person_id uuid not null references person(id),
  recorded_by_user_id uuid references app_user(id),
  recorded_by_label text not null check (length(recorded_by_label) between 1 and 200),
  via text not null check (via in ('personal','station','api')),
  values jsonb not null,
  evaluation jsonb not null,
  outcome text not null check (outcome in ('ok','deviation')),
  corrective_action jsonb,
  late boolean not null,
  corrects_entry_id uuid unique references check_entry(id),
  correction_reason text check (length(correction_reason) between 3 and 500),
  prev_hash text not null check (prev_hash ~ '^[0-9a-f]{64}$'),
  hash text not null check (hash ~ '^[0-9a-f]{64}$'),
  check ((corrects_entry_id is null) = (correction_reason is null)),
  check (outcome = 'ok' or corrective_action is not null),
  unique (organization_id, seq)
);
create index check_entry_time_idx on check_entry (organization_id, performed_at desc);
create index check_entry_template_idx on check_entry (template_id, performed_at desc);
create index check_entry_equipment_idx on check_entry (equipment_id, performed_at desc) where equipment_id is not null;
create index check_entry_person_idx on check_entry (performed_by_person_id);
create index check_entry_due_idx on check_entry (due_id) where due_id is not null;
create trigger check_entry_append_only before update or delete on check_entry for each row execute function ov_reject_change();
create trigger check_entry_no_truncate before truncate on check_entry for each statement execute function ov_reject_change();
create trigger check_entry_person_not_archived before insert on check_entry for each row execute function ov_person_not_archived('performed_by_person_id');

alter table check_due add constraint check_due_entry_fk foreign key (entry_id) references check_entry(id);

create table deviation (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  entry_id uuid not null unique references check_entry(id),
  template_id uuid not null references check_template(id),
  equipment_id uuid references equipment(id),
  detected_at timestamptz not null,
  summary text not null check (length(summary) between 1 and 300),
  corrective_action jsonb not null,             -- kopija ukrepa vnosa za sezname
  follow_up_required boolean not null default false,
  follow_up_due_id uuid references check_due(id),
  follow_up_entry_id uuid references check_entry(id),
  note text check (length(note) <= 2000),
  status text not null default 'open' check (status in ('open','closed')),
  closed_at timestamptz,
  closed_by uuid references app_user(id),
  close_note text check (length(close_note) between 3 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status = 'closed') = (closed_at is not null and close_note is not null))
);
create index deviation_status_idx on deviation (organization_id, status, detected_at desc);
create trigger zz_bump_updated_at before update on deviation for each row execute function ov_bump_updated_at();

alter table check_due add constraint check_due_follow_up_fk foreign key (follow_up_of_deviation_id) references deviation(id);
```

Brisanje najemnika in ponastavitev za teste že potekata z `session_replication_role = replica`, zato ju sprožilniki, ki dovoljujejo le dodajanje, ne blokirajo. `job_kind_check` se ne spremeni: vsak izvoz v tej spremembi je sinhron.

### 0005_haccp_staff_suppliers.sql

```sql
create table staff_record (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  person_id uuid not null references person(id),
  kind text not null check (kind in ('ifsg_certificate','ifsg_instruction','lmhv_training','other_training')),
  done_on date not null,
  next_due_on date check (next_due_on is null or next_due_on > done_on),
  issuer text check (length(issuer) <= 200),       -- zdravstveni urad ali izvajalec usposabljanja
  topics text check (length(topics) <= 2000),
  duration_minutes smallint check (duration_minutes between 1 and 2400),
  exempt boolean not null default false,          -- LMHV § 4(2) poklicno usposabljanje
  file_id uuid references file(id) on delete set null,
  signature_file_id uuid references file(id) on delete set null,
  note text check (length(note) <= 1000),
  created_by uuid references app_user(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index staff_record_person_idx on staff_record (person_id, kind, done_on desc);
create index staff_record_due_idx on staff_record (organization_id, next_due_on) where next_due_on is not null;
create trigger zz_bump_updated_at before update on staff_record for each row execute function ov_bump_updated_at();
create trigger staff_record_person_not_archived before insert on staff_record for each row execute function ov_person_not_archived('person_id');

create table supplier (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  name text not null check (length(name) between 1 and 200),
  street text, postal_code text, city text,
  contact_name text check (length(contact_name) <= 120),
  phone text check (length(phone) <= 60),
  email text check (length(email) <= 200),
  products text check (length(products) <= 1000),
  approval_number text check (length(approval_number) <= 60),   -- identifikacijska oznaka, neobvezno
  note text check (length(note) <= 1000),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index supplier_name_key on supplier (organization_id, lower(name)) where archived_at is null;
create trigger zz_bump_updated_at before update on supplier for each row execute function ov_bump_updated_at();
```

Datoteke evidenc osebja se shranijo z `file.person_id = staff_record.person_id`, zato jih obstoječa anonimizacija izbriše.
`next_due_on` se shrani samo pri ročnem vnosu (drugo usposabljanje ali izrecno določen datum); za `ifsg_instruction` in `lmhv_training` se datum zapadlosti ob branju izračuna iz najnovejšega zapisa in `haccp_settings`, zato sprememba cikla s 24 na 12 mesecev učinkuje takoj, brez prepisovanja vrstic.

### 0006_haccp_allergens_concept.sql

```sql
create table dish (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  name text not null check (length(name) between 1 and 120),
  category text check (length(category) <= 60),
  current_version integer not null default 1,
  position integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index dish_name_key on dish (organization_id, lower(name)) where archived_at is null;
create trigger zz_bump_updated_at before update on dish for each row execute function ov_bump_updated_at();

create table dish_version (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  dish_id uuid not null references dish(id),
  version integer not null check (version >= 1),
  allergens jsonb not null,                       -- vseh 14 ključev, glej src/shared/haccp/labels.ts ALLERGENS
  recipe_note text check (length(recipe_note) <= 2000),
  valid_from date not null,
  responsible text check (length(responsible) <= 120),
  created_by uuid references app_user(id),
  created_at timestamptz not null default now(),
  unique (dish_id, version)
);
create trigger dish_version_immutable before update or delete on dish_version for each row execute function ov_reject_change();

create table haccp_concept_version (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  version integer not null check (version >= 1),
  status text not null default 'draft' check (status in ('draft','released')),
  scope_note text check (length(scope_note) <= 4000),   -- opis obrata, jedilnik, procesi
  change_note text check (length(change_note) <= 500),
  valid_from date,
  released_at timestamptz,
  released_by uuid references app_user(id),
  created_by uuid references app_user(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status = 'released') = (released_at is not null and valid_from is not null)),
  unique (organization_id, version)
);
create unique index haccp_concept_one_draft on haccp_concept_version (organization_id) where status = 'draft';
create trigger zz_bump_updated_at before update on haccp_concept_version for each row execute function ov_bump_updated_at();

create table haccp_concept_step (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  concept_version_id uuid not null references haccp_concept_version(id),
  position integer not null,
  process_step text not null check (length(process_step) between 1 and 200),
  hazard text not null check (length(hazard) between 1 and 500),
  hazard_kind text not null check (hazard_kind in ('biological','chemical','physical','allergen')),
  control_measure text not null check (length(control_measure) between 1 and 1000),
  classification text not null check (classification in ('PRP','oPRP','CCP')),
  critical_limit text check (length(critical_limit) <= 300),
  monitoring text check (length(monitoring) <= 500),
  corrective_action text check (length(corrective_action) <= 500),
  verification text check (length(verification) <= 500),
  responsible text check (length(responsible) <= 120),
  template_id uuid references check_template(id),
  check (classification <> 'CCP' or (critical_limit is not null and monitoring is not null and corrective_action is not null)),
  unique (concept_version_id, position)
);

-- Potrjeni koncept in njegovi koraki so nespremenljivi; osnutek je mogoče spremeniti in izbrisati.
create function haccp_concept_guard() returns trigger language plpgsql as $$
declare s text;
begin
  if tg_table_name = 'haccp_concept_version' then
    if old.status = 'released' then raise exception 'released concept is immutable' using errcode = 'P0001'; end if;
  else
    select status into s from haccp_concept_version
      where id = case when tg_op = 'INSERT' then new.concept_version_id else old.concept_version_id end;
    if s = 'released' then raise exception 'released concept is immutable' using errcode = 'P0001'; end if;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger haccp_concept_version_guard before update or delete on haccp_concept_version for each row execute function haccp_concept_guard();
create trigger haccp_concept_step_guard before insert or update or delete on haccp_concept_step for each row execute function haccp_concept_guard();
```

Objava: en stavek `update haccp_concept_version set status='released', released_at=now(), valid_from=… where
status='draft'` (zaščita preveri `old.status`, ki je še vedno `draft`).

### 0007_haccp_export.sql

```sql
create table inspector_link (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  token_hash text not null unique,                -- sha256 žetona; žeton se prikaže enkrat
  label text not null check (length(label) between 1 and 120),
  date_from date not null,
  date_to date not null check (date_to >= date_from),
  template_ids uuid[],                            -- null = vse predloge
  include_staff boolean not null default true,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  use_count integer not null default 0,
  last_used_at timestamptz,
  created_by uuid references app_user(id),
  created_at timestamptz not null default now(),
  check (expires_at <= created_at + interval '30 days')
);
create index inspector_link_org_idx on inspector_link (organization_id, created_at desc);
```

### Povezave GDPR (L0)

- `ART15_TABLES` dobi `staff_record`, `check_entry`, `app_user`; izvoz po členu 15 navede dokazila zaposlenih s priponkami, vnose, ki jih je oseba izvedla (predloga, čas, rezultat), in povezani račun (ime, e-pošta, vloge).
- `PERSON_EXPORT` dobi nove stolpce osebe; `pin_hash`, `pin_failed`, `pin_locked_until`, `pin_set_at` gredo v `PERSON_NOT_EXPORTED` (zgoščena vrednost ni podatek o osebi; izvoz pravi »PIN gesetzt: ja/nein«).
- `anonymise()` dodatno izbriše vrstice `staff_record` osebe (njihove datoteke gredo skozi obstoječo logiko datotek), nastavi `pin_hash`, `preferred_language`, `kitchen_role`, `employed_*` na null, ohrani `is_staff` in `initials`, `app_user.person_id` pa nastavi na null. Vrstice `check_entry` ostanejo nedotaknjene (samo dodajanje, obveznost evidentiranja). Seznami in PDF anonimiziranega izvajalca kažejo kot `<initials> (anonymisiert)`.
- Zgoščena vrednost vnosa nikoli ne vsebuje imen, samo `performed_by_person_id`, zato anonimizacija ohrani veljavnost verige.

## 2. API

Vse pod `/api/v1`, vse s `schema: { tags, summary, …, response }` (OpenAPI), vsi zapisi so revidirani v isti transakciji. Oblike so sheme zod v `src/shared/haccp/<file>.ts` z navedenim imenom. »Raven« pomeni zahtevano raven modula. Datoteke poti so v `src/server/routes/haccp/`.

### Plan (`plan.ts`, modul `plan`, oznaka `plan`)

| Metoda | Pot | Raven | Zahteva | Odgovor |
|---|---|---|---|---|
| GET | /plan/equipment | branje | `equipmentListQuery` | `equipmentList` |
| POST | /plan/equipment | pisanje | `equipmentCreate` | `equipment` |
| PATCH | /plan/equipment/:id | pisanje (If-Match) | `equipmentPatch` | `equipment` |
| POST | /plan/equipment/:id/archive | pisanje | – | `equipment` |
| GET | /plan/limit-profiles | branje | – | `limitProfileList` (trenutni + število v zgodovini) |
| GET | /plan/limit-profiles/:key/versions | branje | – | `limitProfileVersions` |
| POST | /plan/limit-profiles/:key/versions | pisanje | `limitProfileChange` (min, max, reason) | `limitProfile` |
| GET | /plan/templates | branje | `templateListQuery` | `templateList` |
| GET | /plan/templates/:id | branje | – | `templateDetail` (predloga, različice, ID-ji naprav) |
| POST | /plan/templates | pisanje | `templateCreate` | `templateDetail` |
| PATCH | /plan/templates/:id | pisanje (If-Match) | `templatePatch` (name, schedule, active, position, equipmentIds, retentionYears) | `templateDetail` |
| POST | /plan/templates/:id/versions | pisanje | `templateVersionCreate` (definition, changeNote) | `templateDetail` |
| POST | /plan/templates/:id/archive | pisanje | – | `templateDetail` |
| GET | /plan/closed-days | branje | – | `closedDayList` |
| POST | /plan/closed-days | pisanje | `closedDayCreate` | `closedDay` |
| DELETE | /plan/closed-days/:id | pisanje | – | 204 |
| GET | /plan/settings | branje | – | `haccpSettings` |
| PATCH | /plan/settings | pisanje (If-Match) | `haccpSettingsPatch` (lateGraceMinutes, oralAllergenNotice) | `haccpSettings` |

### Vnos (`checks.ts`, modul `checks`, oznaka `checks`)

| Metoda | Pot | Raven | Zahteva | Odgovor |
|---|---|---|---|---|
| GET | /checks/today | branje | `todayQuery` (date?) | `todayView` (zapadlosti z definicijo predloge, napravo, stanjem; zamujene zadnjih 7 dni; predloge po potrebi) |
| GET | /checks/templates/:id | branje | `captureQuery` (equipmentId?) | `captureForm` (definicija trenutne različice z razrešenimi omejitvami) |
| GET | /checks/performers | branje | – | `performerList` (aktivni zaposleni: id, prikazno ime, začetnice, hasPin, locked) |
| POST | /checks/evaluate | branje | `entryDraft` | `evaluation` (brez zapisa; za sprotno povratno informacijo) |
| POST | /checks/entries | pisanje | `entryCreate` | `entry` (201); 422 `corrective-action-required` z `evaluation` |
| POST | /checks/entries/:id/corrections | pisanje | `entryCorrection` (values, reason, correctiveAction?, performer?) | `entry` (201) |
| POST | /checks/due/:id/skip | pisanje | `dueSkip` (reason, performer?) | `due` |
| POST | /checks/files | pisanje | surovo telo (`image/jpeg`, `image/png`, `image/webp`), `fileUploadQuery` (namen fotografija/podpis) | `uploadedFile` (id) |

`POST /checks/entries` in `/corrections` sta v `IDEMPOTENT_ROUTES` (dvojni dotik ne sme ustvariti dveh vnosov).
`entryCreate = { templateId, equipmentId?, dueId?, performedAt, values, correctiveAction?: { key?, text }, performer?: { personId, pin } }`.

### Evidenca (`record.ts`, modul `checks`, oznaka `record`)

| Metoda | Pot | Raven | Zahteva | Odgovor |
|---|---|---|---|---|
| GET | /record/entries | branje | `entryListQuery` (from, to, templateId, equipmentId, personId, outcome, late, corrected, cursor, limit) | `entryList` |
| GET | /record/entries/:id | branje | – | `entryDetail` (vnos, veriga popravkov, odstopanje, zapadlost, različica predloge) |
| GET | /record/coverage | branje | `coverageQuery` (from, to) | `coverage` (po dnevu in predlogi: zapadlo, opravljeno, pozno, zamujeno, preskočeno) |
| GET | /record/chain/verify | branje | – | `chainVerification` ({ ok, count, headSeq, headHash, brokenAtSeq?, reason?, verifiedAt }) |
| GET | /record/files/:id | branje | – | bajti fotografije ali podpisa, na katere se sklicuje vnos organizacije |

### Odstopanja (`deviations.ts`, modul `deviations`, oznaka `deviations`)

| Metoda | Pot | Raven | Zahteva | Odgovor |
|---|---|---|---|---|
| GET | /deviations | branje | `deviationListQuery` (status, from, to, templateId, cursor) | `deviationList` |
| GET | /deviations/:id | branje | – | `deviationDetail` |
| PATCH | /deviations/:id | pisanje (If-Match) | `deviationPatch` (note) | `deviationDetail` |
| POST | /deviations/:id/follow-up | pisanje | `followUpCreate` (dueAt, equipmentId?) | `deviationDetail` |
| POST | /deviations/:id/close | pisanje | `deviationClose` (note) | `deviationDetail`; 409 `follow-up-open` |

### Ekipa (`staff.ts`, modul `staff`, oznaka `staff`)

| Metoda | Pot | Raven | Zahteva | Odgovor |
|---|---|---|---|---|
| GET | /staff | branje | `staffListQuery` (active, q) | `staffList` (s stanjem zapadlosti po vrsti dokazila) |
| POST | /staff | pisanje | `staffCreate` (firstName, lastName, initials?, kitchenRole, employedFrom?) | `staffMember` |
| GET | /staff/:personId | branje | – | `staffMember` |
| PATCH | /staff/:personId | pisanje (If-Match) | `staffPatch` (kitchenRole, staffActive, initials, preferredLanguage, employedFrom, employedUntil, userId) | `staffMember` |
| PUT | /staff/:personId/pin | pisanje ali povezani uporabnik za lastno osebo | `pinSet` (pin) | 204 |
| POST | /staff/:personId/pin/unlock | pisanje | – | 204 |
| GET | /staff/:personId/records | branje | – | `staffRecordList` |
| POST | /staff/:personId/records | pisanje | `staffRecordCreate` | `staffRecord` |
| PATCH | /staff/records/:id | pisanje (If-Match) | `staffRecordPatch` | `staffRecord` |
| PUT | /staff/records/:id/file?slot=certificate\|signature | pisanje | surovo telo (PDF, JPEG, PNG) | `staffRecord` |
| GET | /staff/records/:id/file?slot= | branje | – | bajti |
| GET | /staff/due | branje | `staffDueQuery` (withinDays = 30) | `staffDueList` |
| GET | /staff/settings | branje | – | `staffSettings` |
| PATCH | /staff/settings | pisanje (If-Match) | `staffSettingsPatch` (ifsgInstructionMonths 12/24, lmhvRefreshMonths) | `staffSettings` |

### Dobavitelji (`suppliers.ts`, modul `suppliers`, oznaka `suppliers`)

GET /suppliers (branje, `supplierListQuery` → `supplierList`), POST /suppliers (pisanje, `supplierCreate` → `supplier`), GET /suppliers/:id (branje, `supplierDetail` z zadnjimi 50 vnosi prejema blaga, katerih vrednosti vsebujejo `{ "id": supplierId }`, najdenimi z `jsonb_path_exists`), PATCH /suppliers/:id (pisanje, If-Match, `supplierPatch`), POST /suppliers/:id/archive (pisanje). `GET /checks/templates/:id` sam razreši polja `choice` z `source: "suppliers"` (modul `checks`), zato osebje za izbiro ne potrebuje pravice `suppliers`.

### Alergeni in koncept HACCP (`allergens.ts`, `concept.ts`)

| Metoda | Pot | Modul, raven | Zahteva | Odgovor |
|---|---|---|---|---|
| GET | /allergens/dishes | allergens branje | `dishListQuery` | `dishList` (trenutna različica v vrstici) |
| POST | /allergens/dishes | allergens pisanje | `dishCreate` (name, category, allergens, recipeNote, validFrom) | `dishDetail` |
| GET | /allergens/dishes/:id | allergens branje | – | `dishDetail` (različice) |
| PATCH | /allergens/dishes/:id | allergens pisanje (If-Match) | `dishPatch` (name, category, position) | `dishDetail` |
| POST | /allergens/dishes/:id/versions | allergens pisanje | `dishVersionCreate` | `dishDetail` |
| POST | /allergens/dishes/:id/archive | allergens pisanje | – | `dishDetail` |
| GET | /allergens/sheet.pdf | allergens branje | `allergenSheetQuery` (dishIds?) | PDF |
| GET | /haccp/concept | haccp branje | – | `conceptOverview` (trenutna potrjena, osnutek, različice) |
| GET | /haccp/concept/versions/:id | haccp branje | – | `conceptVersion` (koraki) |
| POST | /haccp/concept/draft | haccp pisanje | `conceptDraftCreate` (from: current \| starter) | `conceptVersion` |
| PUT | /haccp/concept/draft | haccp pisanje (If-Match) | `conceptDraftSave` (scopeNote, changeNote, steps[]) | `conceptVersion` |
| DELETE | /haccp/concept/draft | haccp pisanje | – | 204 |
| POST | /haccp/concept/draft/release | haccp pisanje | `conceptRelease` (validFrom) | `conceptVersion` |
| GET | /haccp/concept/versions/:id/pdf | haccp branje | – | PDF |

### Export (`exports.ts`, `inspect.ts`, modul `exports`, oznaka `exports`)

| Metoda | Pot | Raven | Zahteva | Odgovor |
|---|---|---|---|---|
| POST | /exports/inspection.pdf | branje | `inspectionExportRequest` (from, to ≤ 366 dni, templateIds?, includeStaff, includeAllergens, includeConcept) | PDF (sinhrono) |
| GET | /exports/checks.csv | branje | `csvExportQuery` (from, to, templateIds?) | CSV (UTF-8 BOM, `;`) |
| GET | /exports/inspector-links | pisanje | – | `inspectorLinkList` |
| POST | /exports/inspector-links | pisanje | `inspectorLinkCreate` (label, from, to, templateIds?, includeStaff, validDays ≤ 30) | `inspectorLinkCreated` (žeton prikazan enkrat, url) |
| POST | /exports/inspector-links/:id/revoke | pisanje | – | `inspectorLink` |
| GET | /inspect/:token | javno, omejena pogostost | – | `inspectionView` (organizacija, obdobje, predloge, povzetek vnosov, odstopanja, pregled osebja, rezultat verige) |
| GET | /inspect/:token/inspection.pdf | javno, omejena pogostost | – | PDF z natanko obsegom povezave |

Poti PDF in CSV zapišejo `export.inspector_pdf` / `export.csv`; javne poti zapišejo `inspector_link.used` (akter "Prüf-Link <label>") in žetone s poteklo veljavnostjo ali preklicane žetone zavrnejo s 410.

### Paketi in začetna nastavitev (`packs.ts`, modul `plan`, oznaka `packs`)

| Metoda | Pot | Raven | Zahteva | Odgovor |
|---|---|---|---|---|
| GET | /packs | branje | – | `packList` (ključ, oznaka, opis, imena predlog, predlogi naprav) |
| GET | /packs/:key | branje | – | `packDetail` |
| POST | /packs/:key/install | pisanje | `packInstall` (equipment: [{ name, kind, limitProfileKey? }], businessType?) | `packInstallResult` |
| GET | /onboarding | branje | – | `onboardingStatus` (businessType, opravljeni koraki) |
| POST | /onboarding/complete | pisanje | – | `onboardingStatus` |

### Spremenjene poti ogrodja (L0)

`GET /overview/counts` (v `src/server/routes/access.ts`) doda `openDues`, `openDeviations`, `staffDue` (null brez pravice modula). `GET /auth/me` že vrne pravice; doda `staffPersonId` in `station: boolean`.

## 3. Definicija predloge in vrednosti vnosa

`check_template_version.definition` (zod `templateDefinition` in `src/shared/haccp/fields.ts`):

```ts
type Limit = { min?: number; max?: number; profile?: string; fromEquipment?: boolean; basis?: string; sourceUrl?: string };
// Neposredna min/max potrebujeta basis + sourceUrl. Prednost: profil naprave (če je fromEquipment in ga naprava ima)
// → poimenovani profil → neposredni min/max. Profili vsebujejo lastno podlago in vir.
type Field =
  | { key: string; type: 'temperature'; label: string; required?: boolean; help?: string; limit?: Limit }
  | { key: string; type: 'number'; label: string; unit: string; required?: boolean; help?: string; min?: number; max?: number; decimals?: 0 | 1 | 2; basis?: string; sourceUrl?: string }
  | { key: string; type: 'yes_no'; label: string; required?: boolean; help?: string; expected?: boolean }
  | { key: string; type: 'choice'; label: string; required?: boolean; help?: string; options?: { key: string; label: string; deviation?: boolean }[]; source?: 'suppliers' }
  | { key: string; type: 'text'; label: string; required?: boolean; help?: string; maxLength?: number }
  | { key: string; type: 'time' | 'date' | 'photo' | 'signature'; label: string; required?: boolean; help?: string };
type Rule = { type: 'max_duration'; from: string; to: string; minutes: number; label: string; basis: string; sourceUrl: string };
type TemplateDefinition = {
  schema: 1;
  fields: Field[];             // 1..20, ključi ^[a-z][a-z0-9_]{0,39}$, enolični
  rules: Rule[];               // 0..3, from/to morata biti časovni polji
  correctiveActions: { key: string; label: string }[];   // predlogi, 0..12
  legalBasis: string;          // prikazano v vmesniku in PDF
  sourceUrl: string;           // https
  intro?: string;              // ena vrstica nad obrazcem
};
```

Vrednosti vnosa `values` (zod `entryValues`): objekt s ključi polj. temperature in number: število JSON (temperatura ena decimalka, −50…300); yes_no: logična vrednost; choice: niz ključa možnosti ali `{ "id": uuid, "name": string }` za `source: "suppliers"` (ime je posnetek); text: niz; time: `"HH:MM"` (časovni pas organizacije, dan `performedAt`; `to` pred `from` pomeni naslednji dan); date: `"YYYY-MM-DD"`; photo in signature: ID datoteke (uuid) iz `POST /checks/files`. Manjkajoča neobvezna polja so odsotna, nikoli null.

Ocena vnosa `evaluation` (zapiše jo strežnik, nikoli odjemalec):

```json
{ "outcome": "deviation",
  "checks": [
    { "field": "temp", "ok": false, "value": 9.1, "min": null, "max": 7, "unit": "°C",
      "profile": "chilled", "profileVersion": 1, "basis": "…", "sourceUrl": "https://…" } ],
  "missingRequired": [] }
```

Pravila za `ok`: temperatura/število znotraj `[min, max]` (vključno); yes_no je enak `expected`; izbrana možnost nima `deviation: true`; `max_duration` minut ≤ omejitev. Polja brez omejitve ne ustvarijo vrstice preverjanja.

### Primer 1: temperatura hlajenja po napravi

```json
{ "schema": 1,
  "intro": "Miss die Temperatur im Gerät, nicht an der Tür.",
  "fields": [
    { "key": "temp", "type": "temperature", "label": "Temperatur", "required": true,
      "limit": { "fromEquipment": true, "profile": "chilled" } },
    { "key": "door_seal_ok", "type": "yes_no", "label": "Tür schließt dicht", "expected": true }
  ],
  "rules": [],
  "correctiveActions": [
    { "key": "adjust", "label": "Regler nachgestellt, in 30 Minuten erneut messen" },
    { "key": "move", "label": "Ware in ein anderes Kühlgerät umgelagert" },
    { "key": "discard", "label": "Ware geprüft und entsorgt" },
    { "key": "service", "label": "Kundendienst gerufen" }
  ],
  "legalBasis": "VO (EG) 852/2004 Anhang II Kap. IX Nr. 5; Tier-LMHV § 7 mit Anlage 5",
  "sourceUrl": "https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX:02004R0852-20210324" }
```

Vrednosti: `{ "temp": 5.2, "door_seal_ok": true }` → `ok`. Pri napravi s profilom `mince` (največ 2 °C) ista predloga `{ "temp": 3.0 }` oceni kot odstopanje.

### Primer 2: ohlajanje kuhane hrane (pravilo trajanja)

```json
{ "schema": 1,
  "intro": "Von 60 °C auf höchstens 7 °C in höchstens 120 Minuten.",
  "fields": [
    { "key": "dish", "type": "text", "label": "Speise oder Charge", "required": true, "maxLength": 120 },
    { "key": "start_time", "type": "time", "label": "Beginn Abkühlen", "required": true },
    { "key": "start_temp", "type": "temperature", "label": "Temperatur zu Beginn", "required": true },
    { "key": "end_time", "type": "time", "label": "Ende Abkühlen", "required": true },
    { "key": "end_temp", "type": "temperature", "label": "Temperatur am Ende", "required": true,
      "limit": { "max": 7, "basis": "BfR „Sicher verpflegt“ (2024): Abkühlen auf ≤ 7 °C; VO (EG) 852/2004 Anhang II Kap. IX Nr. 6",
                 "sourceUrl": "https://www.bfr.bund.de/cm/350/sicher-verpflegt-besonders-empfindliche-personengruppen-in-gemeinschaftseinrichtungen.pdf" } },
    { "key": "method", "type": "choice", "label": "Methode",
      "options": [ { "key": "blast", "label": "Schnellkühler" }, { "key": "ice", "label": "Eiswasserbad" }, { "key": "other", "label": "Anders" } ] }
  ],
  "rules": [
    { "type": "max_duration", "from": "start_time", "to": "end_time", "minutes": 120, "label": "Abkühlzeit",
      "basis": "BfR „Sicher verpflegt“ (2024): 60 °C → ≤ 7 °C in 120 Minuten",
      "sourceUrl": "https://www.bfr.bund.de/cm/350/sicher-verpflegt-besonders-empfindliche-personengruppen-in-gemeinschaftseinrichtungen.pdf" }
  ],
  "correctiveActions": [
    { "key": "discard", "label": "Speise entsorgt" },
    { "key": "reheat", "label": "Auf mindestens 72 °C erhitzt und sofort ausgegeben" }
  ],
  "legalBasis": "VO (EG) 852/2004 Art. 5 und Anhang II Kap. IX Nr. 6",
  "sourceUrl": "https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX:02004R0852-20210324" }
```

Vrednosti: `{ "dish": "Gulasch 12 Portionen", "start_time": "13:10", "start_temp": 74.0, "end_time": "15:25", "end_temp": 6.5, "method": "blast" }` → `max_duration` 135 min > 120 → odstopanje, ki zahteva `corrective_action`.

## 4. Kanonična oblika verige zgoščenih vrednosti

`src/server/haccp/canonical.ts` in `chain.ts`.

- Objekt vsebine (vsi ključi so vedno prisotni; manjkajoče vrednosti so `null`): `{ v: 1, id, organizationId, seq, templateId, templateVersionId, equipmentId, dueId, performedAt, recordedAt, performedBy, recordedBy, via, values, evaluation, outcome, correctiveAction, late, correctsEntryId, correctionReason }`. `performedBy` je ID osebe, `recordedBy` ID uporabnika ali `token:<api_token id>`. Časovni žigi so ISO 8601 UTC z milisekundami (`2026-12-15T07:42:10.123Z`); strežnik pred zgoščevanjem nastavi `recorded_at` z milisekundno natančnostjo.
- Kanonični JSON: ključi objektov rekurzivno razvrščeni po kodnih enotah (`Object.keys().sort()`); brez presledkov; nizi normalizirani NFC in nato `JSON.stringify`; števila kot `JSON.stringify` končnega števila (temperature pred shranitvijo zaokrožene na eno decimalko, zato sta `5` in `5.0` enaka vrednost); seznami po vrstnem redu; `undefined` ni dovoljen.
- `hash = sha256_hex(prev_hash + "\n" + canonical)`; prvi vnos organizacije ima `prev_hash = "0" × 64` in `seq = 1`.
- Zapis: v transakciji vnosa `select pg_advisory_xact_lock(hashtext('haccp-chain:' || org))`, preberi vnos z največjim `seq`, nastavi `seq + 1`, `recorded_at = now()` (ura aplikacije, po zaklepu), izračunaj zgoščeno vrednost in vstavi.
- Preverjanje: beri vnose po `seq` v straneh po 1000 in ponovno izračunaj; zavrni ob vrzeli v `seq`, `prev_hash`, ki ni prejšnji `hash`, ali drugačni ponovno izračunani zgoščeni vrednosti. Rezultat `{ ok, count, headSeq, headHash, brokenAtSeq, reason }`. PDF za pregled izpiše rezultat in zadnjo zgoščeno vrednost; `export.inspector_pdf` jo shrani v razliko, da lahko lastnik primerja dva izvoza.
- Kaj dokazuje: zazna spremenjeno, izbrisano ali vstavljeno vrstico. Prepis celotne verige s strani superuporabnika baze je mogoče zaznati samo s primerjavo zadnje zgoščene vrednosti prejšnjega izvoza (zunanje sidranje ni vključeno).

## 5. Ustvarjanje zapadlosti in pozni vnosi

`src/server/haccp/due.ts`. Urnik (`check_template.schedule`, zod `schedule`):

```ts
type Schedule =
  | { kind: 'daily' }
  | { kind: 'weekdays'; days: (1|2|3|4|5|6|7)[] }
  | { kind: 'weekly'; weekday: 1|2|3|4|5|6|7 }
  | { kind: 'monthly'; day: number /* 1..31, omejeno na zadnji dan meseca */ }
  | { kind: 'times'; times: string[] /* "HH:MM", 1..8 */; days?: (1|…|7)[]; toleranceMinutes?: number /* 15..720, privzeto 120 */ }
  | { kind: 'on_demand' };
```

`ensureDue(db, organizationId, day)` (idempotentno):

1. Če je `day` dan zaprtja (tedenski dan ali znotraj obdobja `dates`) → vrni se; nič ne nastane.
2. Za vsako aktivno nearhivirano predlogo z `schedule.kind <> 'on_demand'`: cilji so dodeljene nearhivirane naprave (`scope = 'equipment'`) ali en cilj `null` (`scope = 'organization'`).
3. Termini in okna (lokalni čas `organization.time_zone`, sprememba poletnega časa pravilno obravnavana z `Intl`):
   - daily / weekdays (če je dan ISO naveden): termin `day`, okno `[day 00:00, day+1 00:00)`.
   - times (če `days` manjka ali vsebuje dan): en termin na uro, okno `[HH:MM, HH:MM + tolerance)`.
   - weekly: termin `week`, `due_on` = dan v tednu ISO za `day`, okno `[ponedeljek 00:00, naslednji ponedeljek 00:00)`; ustvari se samo, ko je `day` v tem tednu.
   - monthly: termin `month`, `due_on` = omejeni dan, okno `[1. dan 00:00, naslednji 1. dan 00:00)`.
   - weekly / monthly, katerih `due_on` je dan zaprtja, se premaknejo na naslednji odprti dan v oknu; če ga ni, ni vrstice.
4. `insert … on conflict do nothing` na `check_due_slot_key`.
5. Predloga ali dodelitev, ustvarjena na `day`, ne dobi vrstic za termine, katerih `window_end` je že potekel.

Klicatelji: `GET /checks/today` (danes), urno vzdrževanje v `src/server/index.ts` (`generateDueForAll`: danes za vsako organizacijo, nato `markMissed`). `markMissed` nastavi `status = 'missed'`, kjer `status = 'open' and window_end <= now()`. Naknadno dodan dan zaprtja, sprememba urnika, odstranitev dodelitve naprave ali arhiviranje za prizadete dni izbrišejo odprte vrstice brez vnosa z `window_end > now()` (so materializacija, ne evidence) in jih znova ustvarijo.

Danes našteje odprte vrstice z `due_on <= today` in `window_end > now`; danes opravljene in preskočene; zamujene zadnjih 7 dni pod »Versäumt – nachtragen«.

Vnos proti zapadlosti: `open` ali `missed` → `done`, nastavijo se `entry_id`, `resolved_at`, `resolved_by`. Drugi vnos za zapadlost `done` → 409 (`due-done`; uporabi popravek). Preskok: `open` ali `missed` → `skipped` z razlogom (revizija `due.skipped`, prikaz v PDF).

Pravilo poznega vnosa (`late` na vnosu, prikaz »nachgetragen«):

```
late = (due != null && recorded_at > due.window_end)
    || (recorded_at - performed_at > haccp_settings.late_grace_minutes)
```

`performed_at` pozneje kot `recorded_at + 5 min` → 422 `performed-in-future`; prej kot `recorded_at − 30 days` → 422 `performed-too-old`. Popravek sam nikoli ni pozen; vsebuje `performed_at` izvirnika.

## 6. Izvedbena področja

L0 in L8 potekata samostojno; L1–L7 vzporedno po L0. »Pripada« pomeni izključni dostop za pisanje med vzporedno fazo. Vsako področje lahko bere vse. Področje, ki potrebuje spremembo v datoteki drugega področja, jo namesto urejanja zapiše v predajno opombo za L8.

| Področje | Pripadajoče datoteke in mape | Spletne poti, ki jih izpolni | API, ki ga izpolni |
|---|---|---|---|
| L0 Temelji (samostojno, zato lahko spreminja tudi obstoječe datoteke, ki jih mora prilagoditi) | `migrations/0002_haccp_access.sql` … `0007_haccp_export.sql`; `src/server/db.ts`, `policy.ts`, `app.ts`, `index.ts`; `src/server/haccp/**` (`canonical.ts`, `chain.ts`, `evaluate.ts`, `due.ts`, `limits.ts`, `pin.ts`, `performer.ts`, `query.ts`, `entries.ts`); `src/server/packs/types.ts`, `src/server/packs/install.ts`, `src/server/packs/test-pack.ts`; `src/server/pdf/table.ts`; `src/server/routes/access.ts`, `privacy.ts`, `src/server/gdpr/service.ts`, `src/server/http/idempotency.ts`; `src/shared/access.ts`, `src/shared/auth.ts`, `src/shared/webhooks.ts`, `src/shared/haccp/fields.ts`, `labels.ts`, `format.ts`, `schedule.ts`; `src/web/App.tsx`, `src/web/lib/nav.ts`, `src/web/lib/waiting.ts`, `src/web/components/Shell.tsx`; `tests/haccp/fixtures.ts`, `tests/haccp/engine.test.ts`, `tests/haccp/foundation.test.ts`; obstoječi testi in specifikacije e2e, ki navajajo vgrajene vloge; `e2e/20-a11y.spec.ts` | nadomestni `index.tsx` v vsaki spodnji mapi | ogrodja v vsaki spodnji datoteki poti |
| L1 Plan | `src/server/routes/haccp/plan.ts`, `src/shared/haccp/plan.ts`, `src/web/pages/haccp/plan/**`, `tests/haccp/plan.test.ts`, `e2e/30-plan.spec.ts` | `/plan/*` (predloge, naprave, omejitve, dnevi zaprtja, nastavitve) | /plan/** |
| L2 Vnos | `src/server/routes/haccp/checks.ts`, `src/shared/haccp/checks.ts`, `src/web/pages/haccp/capture/**`, `tests/haccp/capture.test.ts`, `tests/haccp/station.test.ts`, `e2e/31-capture.spec.ts`, `e2e/32-station.spec.ts` | `/` (Danes, plošča vnosa, izbira izvajalca) | /checks/** |
| L3 Evidenca | `src/server/routes/haccp/record.ts`, `src/server/routes/haccp/deviations.ts`, `src/shared/haccp/record.ts`, `src/shared/haccp/deviations.ts`, `src/web/pages/haccp/record/**`, `src/web/pages/haccp/deviations/**`, `tests/haccp/record.test.ts`, `tests/haccp/deviations.test.ts`, `e2e/33-record.spec.ts`, `e2e/34-deviations.spec.ts` | `/protokoll/:id?`, `/abweichungen/:id?` | /record/**, /deviations/** |
| L4 Ekipa | `src/server/routes/haccp/staff.ts`, `src/server/routes/haccp/suppliers.ts`, `src/shared/haccp/staff.ts`, `src/shared/haccp/suppliers.ts`, `src/web/pages/haccp/team/**`, `src/web/pages/haccp/suppliers/**`, `tests/haccp/staff.test.ts`, `tests/haccp/suppliers.test.ts`, `e2e/35-team.spec.ts`, `e2e/36-suppliers.spec.ts` | `/team/:id?`, `/lieferanten/:id?` | /staff/**, /suppliers/** |
| L5 Alergeni + koncept | `src/server/routes/haccp/allergens.ts`, `src/server/routes/haccp/concept.ts`, `src/server/pdf/allergens.ts`, `src/server/pdf/concept.ts`, `src/shared/haccp/allergens.ts`, `src/shared/haccp/concept.ts`, `src/web/pages/haccp/allergens/**`, `src/web/pages/haccp/concept/**`, `tests/haccp/allergens.test.ts`, `tests/haccp/concept.test.ts`, `e2e/37-allergens.spec.ts`, `e2e/38-concept.spec.ts` | `/allergene/:id?`, `/haccp-konzept/*` | /allergens/**, /haccp/** |
| L6 Export | `src/server/routes/haccp/exports.ts`, `src/server/routes/haccp/inspect.ts`, `src/server/pdf/inspection.ts`, `src/server/haccp-export/**`, `src/shared/haccp/exports.ts`, `src/web/pages/haccp/export/**`, `src/web/pages/haccp/inspect/**`, `tests/haccp/export.test.ts`, `tests/haccp/inspect.test.ts`, `e2e/40-export.spec.ts` | `/export`, javna `/pruefung/:token` | /exports/**, /inspect/** |
| L7 Paketi + začetna nastavitev | `src/server/packs/index.ts`, `src/server/packs/{restaurant,imbiss,food-truck,bakery,butcher,catering,farm-shop}.ts`, `src/server/routes/haccp/packs.ts`, `src/shared/haccp/packs.ts`, `src/web/pages/haccp/onboarding/**`, `src/server/demo/seed.ts`, `tests/demo.test.ts`, `tests/haccp/packs.test.ts`, `tests/haccp/onboarding.test.ts`, `e2e/41-onboarding.spec.ts`, `e2e/60-demo-start.spec.ts` | `/einrichtung` | /packs/**, /onboarding/** |
| L8 Integracija | vse; doda `e2e/50-haccp-happy-path.spec.ts` | – | – |

Samo za branje za L1–L7: celoten mehanizem (`src/server/haccp/**`), `src/shared/haccp/{fields,labels,format,schedule}.ts`, `src/server/pdf/table.ts`, `src/server/packs/{types,install}.ts`, migracije, `db.ts`, `policy.ts`, `App.tsx`, `nav.ts`, `Shell.tsx`. L6 bere poizvedbe evidence L3 samo prek mehanizma (`src/server/haccp/query.ts`, L0), ne prek `record.ts`. L7 kliče `installPack()` iz `install.ts`; tabel neposredno ne spreminja, razen prek javnega API v `seed.ts`.

Datoteke, ki jih nobeno področje ne našteva, so prav tako skupne in samo za branje za L1–L7: ogrodje (`src/web/components/**` z zbirko komponent, `src/web/styles/**`, `src/web/lib/**`, `src/server/http/**`, `src/server/pdf/{brand,record}.ts`, `src/server/routes/*.ts` zunaj `haccp/`), `tests/helpers.ts` in `tests/haccp/fixtures.ts`. Področje, ki potrebuje spremembo, jo zapiše v `HANDOFF-<lane>.md`; uporabi jo L8. Mehanizem vsebuje tudi `src/server/haccp/staffDue.ts` (stanja zapadlosti dokazil zaposlenih za števce; L4 ga nadgradi). L0 je ustvaril vsako zgoraj navedeno datoteko področja, potrebno za registracijo (enajst datotek poti, skupne datoteke shem, `src/server/packs/index.ts`, po eno nadomestno stran na spletno mapo); nato jih spreminja pripadajoče področje. L0 je s skripto nad tabelo preveril, da se nobeni dve področji ne prekrivata.

Preverjanje ločenosti: vsaka navedena pot je ločena datoteka ali mapa; nobena mapa enega področja ne vsebuje datoteke drugega (`routes/haccp/` je razdeljen po imenih datotek, `src/web/pages/haccp/` po podmapah, `src/shared/haccp/` in `tests/haccp/` po datotekah, `e2e/` po številkah). L0 ustvari vsako datoteko iz tabele, zato nobeno področje za registracijo dela ne spreminja `app.ts`, `App.tsx` ali `nav.ts`. Poti L1–L7 so bile razširjene (seznami z zavitimi oklepaji, `/**`) in paroma primerjane s skripto (enaka pot ali pot znotraj druge): brez prekrivanja. L0 preverjanje ponovi pri nalogi 1.13.

## 7. Oblika paketa

`src/server/packs/types.ts` (L0):

```ts
export type BusinessType = 'restaurant' | 'imbiss' | 'food_truck' | 'bakery' | 'butcher' | 'catering' | 'farm_shop';
export interface PackTemplate {
  key: string;                       // stalen med različicami paketa; ponovna namestitev primerja po njem
  name: string;
  category: TemplateCategory;
  scope: 'organization' | 'equipment';
  equipmentKinds?: EquipmentKind[];  // čarovnik dodeli naprave teh vrst
  schedule: Schedule;
  retentionYears: number;
  definition: TemplateDefinition;    // §3; vsaka omejitev in predloga vsebujeta podlago + vir https
}
export interface Pack {
  key: BusinessType;
  version: string;                   // npr. "2026.12.1"
  label: string;
  description: string;
  equipmentSuggestions: { kind: EquipmentKind; name: string; limitProfileKey?: string }[];
  templates: PackTemplate[];
  conceptStarter: (Omit<ConceptStep, 'templateId'> & { templateKey?: string })[];
  furtherReading: { title: string; url: string }[];   // samo povezave, npr. register EU higienskih smernic
}
```

`installPack(tx, actor, pack, { equipment })` (L0): ustvari manjkajoče privzete profile omejitev (`limits.ts`), ustvari navedene naprave, vstavi predloge, katerih `key` še ne obstaja (obstoječe ostanejo nespremenjene tudi pri novejši različici paketa), dodeli naprave po `equipmentKinds`, iz `conceptStarter` ustvari osnutek koncepta, če ga organizacija nima, ter zapiše `pack_install` in `pack.installed`. Ponovni zagon samo dodaja in je idempotenten.

Celoten primer predloge (kot jo napiše L7):

```ts
export const fryingOil: PackTemplate = {
  key: 'frying_oil',
  name: 'Frittierfett prüfen',
  category: 'frying_oil',
  scope: 'equipment',
  equipmentKinds: ['fryer'],
  schedule: { kind: 'daily' },
  retentionYears: 2,
  definition: {
    schema: 1,
    intro: 'Vor dem ersten Frittieren des Tages, je Fritteuse.',
    fields: [
      { key: 'polar', type: 'number', label: 'Polare Anteile', unit: '%', decimals: 0, max: 24,
        basis: 'Richtwert 24 % polare Anteile (DGF), zitiert von der Lebensmittelüberwachung Jena; Art. 14 VO (EG) 178/2002',
        sourceUrl: 'https://zvl.jena.de/system/files/2025-03/11%20sachgerechtes%20Frittieren.pdf' },
      { key: 'set_temp', type: 'temperature', label: 'Eingestellte Temperatur',
        limit: { max: 175, basis: 'VO (EU) 2017/2158 Anhang II (Acrylamid): unter 175 °C frittieren',
                 sourceUrl: 'https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX:32017R2158' } },
      { key: 'sensory_ok', type: 'yes_no', label: 'Geruch, Farbe und Schaum unauffällig', expected: true },
      { key: 'action', type: 'choice', label: 'Fett heute',
        options: [ { key: 'none', label: 'Weiter verwendet' }, { key: 'topped', label: 'Nachgefüllt' }, { key: 'changed', label: 'Gewechselt' } ] }
    ],
    rules: [],
    correctiveActions: [
      { key: 'change', label: 'Fett vollständig gewechselt' },
      { key: 'lower_temp', label: 'Temperatur gesenkt' }
    ],
    legalBasis: 'Art. 14 VO (EG) 178/2002; VO (EU) 2017/2158 Anhang II Teil A',
    sourceUrl: 'https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX:32017R2158'
  }
};
```

Predloge po vrsti obrata (samo imena; besedila, urnike in polja na novo napiše L7; »(Gerät)« = po napravi, »(Bedarf)« = po potrebi):

- **restaurant**: temperatura hlajenja (naprava), temperatura zamrzovanja (naprava), prejem blaga (po potrebi), temperatura v sredici pri toplotni obdelavi (po potrebi), ohranjanje toplote pri izdaji, ohlajanje vnaprej pripravljenih jedi (po potrebi), jedi s surovim jajcem (po potrebi), dnevno čiščenje, tedensko čiščenje, kontrola škodljivcev, maščoba za cvrtje (naprava), preverjanje termometra (naprava), vzdrževanje in popravila (po potrebi).
- **imbiss**: temperatura hlajenja (naprava), temperatura zamrzovanja (naprava), hlajenje mletega mesa (naprava), prejem blaga (po potrebi), temperatura v sredici mesnega nabodala (po potrebi), ohranjanje toplote, maščoba za cvrtje (naprava), dnevno čiščenje, tedensko čiščenje, kontrola škodljivcev, preverjanje termometra (naprava), vzdrževanje in popravila (po potrebi).
- **food_truck**: kontrola hlajenja pred odhodom (po potrebi), temperatura hlajenja (naprava), temperatura zamrzovanja (naprava), prejem blaga (po potrebi), temperatura v sredici pri toplotni obdelavi (po potrebi), ohranjanje toplote, maščoba za cvrtje (naprava), rezervoar čiste in odpadne vode, dnevno čiščenje, kontrola škodljivcev, preverjanje termometra (naprava), vzdrževanje in popravila (po potrebi).
- **bakery**: prejem blaga (po potrebi), temperatura hlajenja izdelkov s smetano in kremo (naprava), temperatura zamrzovanja (naprava), dnevno čiščenje vključno z napravo za stepanje smetane, tedensko čiščenje, kontrola moljev in glodavcev, ohranjanje toplote prigrizkov, barva peke in akrilamid (po potrebi), preverjanje termometra (naprava), vzdrževanje in popravila (po potrebi).
- **butcher**: temperatura hlajenja po vrsti mesa (naprava, profili meso, perutnina, mesni pripravek, drobovina, mleto meso), temperatura zamrzovanja (naprava), prejem blaga s poreklom in serijo (po potrebi), proizvodnja in prodaja mletega mesa (po potrebi), čiščenje mlinčka in rezalnika, dnevno čiščenje, poparjanje in kuhanje klobas (po potrebi), ohlajanje (po potrebi), kontrola škodljivcev, preverjanje termometra (naprava), vzdrževanje in popravila (po potrebi).
- **catering** (menza, catering, kuhinja vrtca): temperatura hlajenja (naprava), temperatura zamrzovanja (naprava), prejem blaga (po potrebi), temperatura v sredici pri kuhanju in regeneraciji (po potrebi), ohranjanje toplote in izdaja, predaja pri prevozu (po potrebi), temperatura ob prihodu v razdelilno kuhinjo (po potrebi), ohlajanje (po potrebi), Cook & Chill (po potrebi), vzorci za hrambo (po potrebi), jedi s surovim jajcem (po potrebi), dnevno čiščenje, tedensko čiščenje, kontrola škodljivcev, preverjanje termometra (naprava), vzdrževanje in popravila (po potrebi).
- **farm_shop**: temperatura hlajenja (naprava), temperatura zamrzovanja (naprava), prejem kupljenega blaga (po potrebi), dnevno čiščenje, tedensko čiščenje, kontrola škodljivcev, preverjanje termometra (naprava), pitna voda iz lastne oskrbe (po potrebi).

Privzeti profili omejitev (`src/server/haccp/limits.ts`, L0), vsak s podlago in virom https:

| ključ | oznaka | min | max | najmanj strogo | podlaga |
|---|---|---|---|---|---|
| chilled | Kühlware allgemein | – | 7 | – | BfR „Sicher verpflegt“ Tab. 2; VO 852/2004 Anh. II Kap. IX Nr. 5 |
| meat | Fleisch | – | 7 | max 7 | Tier-LMHV Anlage 5 |
| poultry | Geflügelfleisch | – | 4 | max 4 | Tier-LMHV Anlage 5 |
| meat_preparation | Fleischzubereitungen | – | 4 | max 4 | Tier-LMHV Anlage 5 |
| offal | Innereien | – | 3 | max 3 | Tier-LMHV Anlage 5 |
| mince | Hackfleisch | – | 2 | max 2 | Tier-LMHV Anlage 5 |
| frozen | Tiefkühlware | – | −18 | max −18 | TLMV § 2; VO (EG) 37/2005 |
| frozen_cabinet | Tiefkühltruhe im Verkauf | – | −15 | max −15 | TLMV § 2 Abs. 4 (kurzzeitig bis 3 °C wärmer) |
| hot_holding | Heißhalten | 65 | – | min 60 | BfR-Stellungnahme Heißhalten (≥ 60 °C); 65 °C als verbreitete Vorgabe der Länder |
| core | Kerntemperatur | 72 | – | – | BfR „Sicher verpflegt“ (72 °C, 2 Minuten) |
| cook_chill | Cook & Chill | – | 4 | – | BfR „Sicher verpflegt“ (< 4 °C in 90 Minuten) |

## 8. Tveganja in odprta vprašanja

Tveganja
- **Vzporedno preoblikovanje lupine in strani** (drug pomočnik v ločenem delovnem drevesu). L0 ureja `Shell.tsx`, `App.tsx`, `nav.ts`. Ukrep: L0 začni iz `main` po združitvi preoblikovanja; L0 omeji spremembo lupine samo na vir vrstice zavihkov (oznaka navigacije `tab`).
- **Napačne privzete omejitve** povzročijo napačne ugotovitve: vsaka omejitev ima podlago in vir, zakonske lahko postanejo samo strožje, ohranjanje toplote je privzeto 65 °C z dovoljenimi 60 °C.
- **Prepis verige s strani superuporabnika** brez prejšnje zadnje zgoščene vrednosti ni zaznan; PDF jo izpiše, zunanje sidranje je poznejša sprememba.
- **Sinhroni PDF** za obdobje 366 dni z veliko napravami lahko traja več sekund; izmeri L6, v opravilo (`job_kind_check`) se premakne le, če preseže 10 s.
- **Ugibanje PIN postaje**: 4 števke; po 5 poskusih 15-minutni zaklep in omejitev hitrosti poti.
- **Ura skupne naprave** (`performed_at`) je lahko napačna; strežnik zavrne prihodnje čase in označi pozne vnose.

Odprta vprašanja za lastnika izdelka
1. Hramba: vnosi se v različici 1 hranijo za vedno. Naj jih aplikacija izbriše po `retention_years` (2 leti, 1 leto za zamrznjeno skladiščenje po Uredbi 37/2005)?
2. Ali lokalni organ sprejme elektronsko ime in PIN kot »Unterschrift« (dosje: nepreverjeno)? Polje podpisa obstaja za organe, ki želijo narisan podpis.
3. Naj bo `staff` (zdravstvena potrdila) modul z MFA, ki vodji kuhinje naloži nastavitev drugega dejavnika?
4. Imena kontaktnih oseb dobavitelja: jih ob arhiviranju dobavitelja anonimizirati ali ohraniti za petletno priporočilo sledljivosti?
5. Obnovitveno usposabljanje LMHV: privzeto brez samodejne zapadlosti (zakon pravi »po potrebi«); čarovnik predlaga 12 mesecev (praksa v Bremnu). Potrdi.
6. V L8 izbrisati `Overview.tsx` ali ga ohraniti dostopnega pod `/uebersicht`?
