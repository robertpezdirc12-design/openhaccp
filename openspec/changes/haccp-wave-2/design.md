# Design: haccp-wave-2

## Context

`haccp-core` (design.md te spremembe) je pred začetkom v celoti združen. Vsebuje mehanizem v `src/server/haccp/` (`canonical`, `chain`, `evaluate`, `due`, `entries.recordEntry`, `query`, `pin`, `performer`, `limits`, `staffDue`), migracije `0002`–`0007`, datoteke področij pod `src/server/routes/haccp/`, `src/shared/haccp/`, `src/web/pages/haccp/<folder>/`, urno vzdrževanje v `src/server/index.ts`, PDF za pregled (`src/server/pdf/inspection.ts`) in namestitveni program paketov. Ta sprememba razširi natanko te datoteke in doda nove; nikoli ne ureja že izdane migracije.

Vhodi: `openhaccp-research/feature-gap.md` (matrika razlik glede na DIE HACCP APP, CheckTouch, flowtify), dosje (`gates`: vnos brez povezave na telefonih, pripisana evidenca samo z dodajanjem, PDF za pregled z enim dotikom, tiskljivi obrazci podobni papirnatim; `risks`: osebje z malo znanja nemščine na skupnih ali starih telefonih).

Cilji: vnos brez omrežja, ki mu pregledovalec lahko zaupa; zasloni v jeziku osebja; lastnik izve za težave brez odpiranja aplikacije; struktura za kuhinje s prostori in drugo lokacijo; senzorji katerega koli proizvajalca; kontrolni seznami in notranji pregledi; vse zgrajeno v šestih vzporednih področjih v eni noči.

Ni cilj: glej proposal.md (strojna oprema senzorjev določenega proizvajalca, nadzor franšiz, dodatni SSO, izvorne aplikacije, Uredba 853/2004, plačljive storitve tretjih oseb in seznam »pozneje«).

## Decisions

### D1 Ohranjena načela

- **En mehanizem.** Dogodki, kontrolni seznami in ogledi so predloge novih kategorij (`incident`, `checklist`, `audit`), ne nove vrste evidenc. Senzorske vrednosti, ki izpolnijo zapadlost, postanejo običajni vnosi. Pomanjkljivosti so izpeljane vrstice vnosa ogleda, nikoli druga evidenca istega dejstva.
- **Samo dodajanje in veriga.** Vsak nov zapis s pravno težo je `check_entry`. Tudi `sensor_reading` je samo z dodajanjem (sprožilec), a zunaj verige: je surov vhod; vnos, ki ga je ustvaril, je v verigi.
- **Brez antidatiranja.** Vnosi brez povezave ohranijo čas naprave v `performed_at`; pravilo poznega vnosa iz `haccp-core` (`recorded_at` po koncu okna ali več kot `late_grace_minutes` po `performed_at`) ostane, zato je vnos, sinhroniziran dve uri pozneje, »nachgetragen«. Dodatna oznaka »offline erfasst« pojasni razlog, ga ne opravičuje.
- **Omejitve s pravno podlago.** Senzorji se ocenjujejo po enakih razrešenih omejitvah kot ročni vnos; nič novega ni trdo kodirano.

### D2 Kanonična oblika 2

Novi vnosi dobijo zgoščeno vrednost z `v: 2`: vsebina oblike 1 ter `siteId`, `note`, `capture`. `check_entry` dobi `canonical_version` (1 za vse obstoječe vrstice, 2 za nove); `verifyChain` izbere graditelj vsebine po tem stolpcu, zato se stare vrstice preverijo nespremenjene. `capture` je `null` pri spletnem vnosu, sicer `{ mode: 'offline' | 'sensor', deviceId?, queuedAt?, clockSkewMs?, matchedDue?, dueConflict?, sourceId?, readingId? }`, z izpuščenimi manjkajočimi ključi (kanonični JSON razvrsti ključe; `undefined` ni dovoljen, zato graditelji manjkajoče ključe izpustijo). Pri senzorskih vnosih je `performedBy` enak `null`, `recordedBy` pa `sensor:<source id>`. Imena še vedno nikoli niso del zgoščene vrednosti.

### D3 Lokacije in območja

Organizacija ima eno ali več **lokacij** (Standort); vsaka dobi lokacijo s svojim imenom v migraciji 0008 in `haccp_settings.default_site_id`. **Območja** (Bereich, Raum) pripadajo lokaciji. Naprava pripada lokaciji in po potrebi območju. Predloga ima `site_id` (null = vse lokacije) in `area_id` (za predloge na ravni organizacije, kot je čiščenje; predloge na ravni naprave prevzamejo območje naprave). Dnevi zaprtja imajo `site_id` (null = vse lokacije). Zapadlosti in vnosi vsebujejo `site_id`. Veriga zgoščenih vrednosti ostane po organizaciji (eno zaporedje, ena glava), zato premik naprave med lokacijami nikoli ne spremeni evidence. Računi postaj so vezani na lokacijo prek `station_profile`.

### D4 Delo brez povezave je funkcija odjemalca s strogim strežnikom

Storitveni delavec streže samo lupino in statična sredstva. Podatki za vnos brez povezave prihajajo iz izrecnega paketa (`GET /sync/bundle`), shranjenega v IndexedDB, ne iz predpomnjenih odgovorov API. Vnosi gredo v čakalno vrsto naprave in prek `POST /sync/entries`, ki vsak element obdela z `recordEntry`. Strežnik napravi nikoli ne zaupa: znova oceni, preveri PIN, izmeri uro naprave ter odloči o ujemanju in sporih. Nič, kar oseba vnese, se ne zavrže tiho: bodisi postane vnos bodisi ga vodja zavrže z razlogom, ki skupaj s celotno vneseno vsebino pride v revizijski dnevnik.

### D5 Jeziki samo tam, kjer dela osebje

Prevedeno: Danes (ploščice, dejanja osebja), plošča vnosa, skupinski obhod, izbira izvajalca, tipkovnica PIN, obvestila o delu brez povezave, spori sinhronizacije, obrazec dogodka. Nemški ostanejo: navigacijska vrstica, Načrt, Ekipa, Evidenca, Odstopanja, Izvoz, nastavitve, vsak PDF in CSV, e-pošta (lastniki), naslovi strežniških težav. Besedila predlog priloženih paketov so prevedena, kadar je nemško besedilo organizacije še enako besedilu paketa; besedila, ki jih je napisal lastnik, ostanejo nemška (prevajanje lastnih predlog je poznejša sprememba).

### D6 Samo e-pošta iz izhodne vrste

Obvestila so e-poštna sporočila prek obstoječega transporta (`src/server/mail/transport.ts`), v čakalni vrsti `notification` z enoličnim ključem za odpravo dvojnikov, poslana v petminutni zanki. Brez potisnih obvestil in SMS (predlog). Vsebina osebe navaja samo z začetnicami.

### D7 Omejen sprejem meritev

En žeton na vir, en vir na napravo in polje predloge, meritve v °C. Končna točka shrani meritve, lahko opravi odprto zapadlost in sproži alarm. Sama nikoli ne ustvari odstopanja: odstopanje potrebuje osebo in korektivni ukrep, zato alarm namesto tega ustvari zapadlost »izmeri ročno«, ročni vnos pa poteka po običajnem postopku odstopanja.

## 1. Shema podatkovne baze

Dogovori kot v `haccp-core` (`uuidv7()`, `organization_id` v vsaki tabeli, `updated_at` z `ov_bump_updated_at`, `date` za pravno pomembne dneve, temperature `numeric(5,1)`, `ov_reject_change` za nespremenljive tabele). Tipi Kysely sodijo v `src/server/db.ts`.

| Datoteka | Vsebina |
|---|---|
| `0008_haccp_sites.sql` | `site`, `area`, `station_profile`; stolpca lokacije in območja na `equipment`, `check_template`, `closed_day`, `check_due`, `inspector_link`; `check_due.origin`, stolpca prestavitve in opombe; znova ustvarjeni enolični indeksi |
| `0009_haccp_entry_v2.sql` | `check_entry`: `canonical_version`, `site_id`, `note`, `capture`, `via = 'sensor'`, izvajalec pri senzorjih lahko null; kategorije predlog `incident`, `checklist`, `audit`; `sync_receipt` |
| `0010_haccp_findings.sql` | `finding` |
| `0011_haccp_notify.sql` | nastavitve obvestil na `haccp_settings`, `notification_pref`, `notification`, `file.valid_until` |
| `0012_haccp_sensors.sql` | `sensor_source`, `sensor_reading` (samo dodajanje), `sensor_alarm` |

### 0008_haccp_sites.sql

```sql
create table site (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  name text not null check (length(name) between 1 and 120),
  street text, postal_code text, city text,
  position integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index site_name_key on site (organization_id, lower(name)) where archived_at is null;
create trigger zz_bump_updated_at before update on site for each row execute function ov_bump_updated_at();

insert into site (organization_id, name, street, postal_code, city)
  select id, name, street, postal_code, city from organization;
alter table haccp_settings add column default_site_id uuid references site(id);
update haccp_settings s set default_site_id = (select id from site where organization_id = s.organization_id);
-- ov_seed_builtin_roles (create or replace) za nove organizacije vstavi tudi prvo lokacijo in nastavi default_site_id.

create table area (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  site_id uuid not null references site(id),
  name text not null check (length(name) between 1 and 80),
  color text check (color in ('slate','blue','green','amber','red','violet')),
  position integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index area_name_key on area (site_id, lower(name)) where archived_at is null;
create trigger zz_bump_updated_at before update on area for each row execute function ov_bump_updated_at();

create table station_profile (
  user_id uuid primary key references app_user(id),
  organization_id uuid not null references organization(id),
  site_id uuid not null references site(id),
  default_language text not null default 'de' check (default_language in ('de','en','tr','pl','ro','uk','ar')),
  languages text[] not null default '{de}' check (languages <@ array['de','en','tr','pl','ro','uk','ar'] and cardinality(languages) between 1 and 7),
  updated_at timestamptz not null default now(),
  check (default_language = any(languages))
);
create trigger zz_bump_updated_at before update on station_profile for each row execute function ov_bump_updated_at();

alter table equipment add column site_id uuid references site(id), add column area_id uuid references area(id);
update equipment e set site_id = (select default_site_id from haccp_settings where organization_id = e.organization_id);
alter table equipment alter column site_id set not null;
drop index equipment_name_key;
create unique index equipment_name_key on equipment (site_id, lower(name)) where archived_at is null;

alter table check_template add column site_id uuid references site(id), add column area_id uuid references area(id);
alter table closed_day add column site_id uuid references site(id);
drop index closed_day_weekday_key;
create unique index closed_day_weekday_key on closed_day (organization_id, site_id, weekday) nulls not distinct where kind = 'weekly';

alter table check_due
  add column site_id uuid references site(id),
  add column origin text not null default 'plan' check (origin in ('plan','follow_up','one_off','sensor')),
  add column note text check (length(note) <= 300),
  add column postponed_from timestamptz,          -- window_end pred prestavitvijo
  add column postpone_reason text check (length(postpone_reason) between 3 and 300),
  add column postponed_by uuid references app_user(id),
  add column created_by uuid references app_user(id);
update check_due set origin = 'follow_up' where follow_up_of_deviation_id is not null;
update check_due d set site_id = coalesce(
  (select site_id from equipment where id = d.equipment_id),
  (select default_site_id from haccp_settings where organization_id = d.organization_id));
alter table check_due alter column site_id set not null,
  add constraint check_due_origin_follow_up check ((origin = 'follow_up') = (follow_up_of_deviation_id is not null)),
  add constraint check_due_postponed check ((postponed_from is null) = (postpone_reason is null));
drop index check_due_slot_key;
create unique index check_due_slot_key on check_due (template_id, equipment_id, site_id, due_on, slot) nulls not distinct where origin = 'plan';
create index check_due_site_day_idx on check_due (site_id, due_on, status);

alter table inspector_link add column site_id uuid references site(id);   -- null = vsaka lokacija
```

### 0009_haccp_entry_v2.sql

```sql
alter table check_entry
  add column canonical_version smallint not null default 1 check (canonical_version in (1, 2)),
  add column site_id uuid references site(id),
  add column note text check (length(note) between 1 and 1000),
  add column capture jsonb;
alter table check_entry drop constraint check_entry_via_check,
  add constraint check_entry_via_check check (via in ('personal','station','api','sensor')),
  alter column performed_by_person_id drop not null,
  add constraint check_entry_performer_check check ((via = 'sensor') = (performed_by_person_id is null)),
  add constraint check_entry_sensor_ok check (via <> 'sensor' or outcome = 'ok'),
  add constraint check_entry_v2_site check (canonical_version = 1 or site_id is not null);
create index check_entry_site_time_idx on check_entry (site_id, performed_at desc) where site_id is not null;
-- Obstoječe vrstice ohranijo site_id null (oblika 1); poizvedbe berejo coalesce(entry.site_id, due.site_id, equipment.site_id, default site).

alter table check_template drop constraint check_template_category_check,
  add constraint check_template_category_check check (category in ('chill','freeze','goods_in','core_temp','hot_holding','cooling','raw_egg','cleaning','pests','frying_oil','calibration','maintenance','water','retained_sample','incident','checklist','audit','other'));

create table sync_receipt (
  organization_id uuid not null references organization(id),
  client_id uuid not null,
  device_id text not null check (device_id ~ '^[A-Za-z0-9-]{8,64}$'),
  user_id uuid references app_user(id),
  status text not null check (status in ('recorded','obsolete','discarded')),
  entry_id uuid references check_entry(id),
  created_at timestamptz not null default now(),
  primary key (organization_id, client_id),
  check ((status = 'recorded') = (entry_id is not null))
);
create index sync_receipt_created_idx on sync_receipt (created_at);   -- očiščeno po 30 dneh
```

Sprožilec samo za dodajanje na `check_entry` se sproži le ob spremembah vrstic; `alter table … add column` vrstic ne prepiše prek njega. Ponastavitev testov in čiščenje najemnika sprožilce že onemogočita.

### 0010_haccp_findings.sql

```sql
create table finding (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  entry_id uuid not null references check_entry(id),
  field_key text not null,
  title text not null check (length(title) between 1 and 200),     -- oznaka polja ob času ogleda
  site_id uuid not null references site(id),
  area_id uuid references area(id),
  responsible text check (length(responsible) <= 120),            -- prosto besedilo kot dish_version.responsible
  due_on date,
  note text check (length(note) <= 1000),
  status text not null default 'open' check (status in ('open','done')),
  done_at timestamptz,
  done_by uuid references app_user(id),
  done_note text check (length(done_note) between 3 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (entry_id, field_key),
  check ((status = 'done') = (done_at is not null and done_note is not null))
);
create index finding_open_idx on finding (organization_id, status, due_on);
create trigger zz_bump_updated_at before update on finding for each row execute function ov_bump_updated_at();
```

### 0011_haccp_notify.sql

```sql
alter table haccp_settings
  add column daily_report_time text not null default '21:00' check (daily_report_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  add column reminder_minutes smallint not null default 30 check (reminder_minutes between 0 and 240),   -- 0 = izklopljeno
  add column escalation_hours smallint not null default 24 check (escalation_hours between 1 and 168);

create table notification_pref (
  user_id uuid not null references app_user(id),
  organization_id uuid not null references organization(id),
  kind text not null check (kind in ('deviation_alert','due_reminder','daily_report','escalation','sensor_alarm','document_expiry')),
  enabled boolean not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind)
);

create table notification (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  user_id uuid not null references app_user(id),
  kind text not null,
  dedupe_key text not null check (length(dedupe_key) between 1 and 200),
  subject text not null check (length(subject) between 1 and 200),
  body text not null check (length(body) <= 20000),
  status text not null default 'queued' check (status in ('queued','sending','sent','failed','skipped')),
  attempts smallint not null default 0,
  next_attempt_at timestamptz not null default now(),
  claimed_at timestamptz,
  error text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (organization_id, user_id, kind, dedupe_key)
);
create index notification_queue_idx on notification (next_attempt_at) where status in ('queued','sending');
create index notification_created_idx on notification (created_at);   -- očiščeno po 90 dneh

alter table file add column valid_until date;
create index file_valid_until_idx on file (organization_id, valid_until) where valid_until is not null and superseded_at is null;
```

### 0012_haccp_sensors.sql

```sql
create table sensor_source (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  name text not null check (length(name) between 1 and 80),
  equipment_id uuid not null references equipment(id),
  template_id uuid not null references check_template(id),
  field_key text not null check (field_key ~ '^[a-z][a-z0-9_]{0,39}$'),
  token_prefix text not null check (token_prefix ~ '^[a-z0-9]{8}$'),
  token_hash text not null unique,                 -- sha256 hex celotnega žetona; žeton se prikaže enkrat
  alarm_after_minutes smallint not null default 30 check (alarm_after_minutes between 5 and 240),
  silence_minutes smallint not null default 60 check (silence_minutes between 15 and 1440),
  last_seen_at timestamptz,
  last_value numeric(5,1),
  archived_at timestamptz,
  created_by uuid references app_user(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index sensor_source_name_key on sensor_source (organization_id, lower(name)) where archived_at is null;
create trigger zz_bump_updated_at before update on sensor_source for each row execute function ov_bump_updated_at();

create table sensor_reading (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  source_id uuid not null references sensor_source(id),
  measured_at timestamptz not null,
  received_at timestamptz not null default now(),
  value numeric(5,1) not null check (value between -50 and 300),
  unique (source_id, measured_at)
);
create index sensor_reading_time_idx on sensor_reading (source_id, measured_at desc);
create trigger sensor_reading_append_only before update or delete on sensor_reading for each row execute function ov_reject_change();

create table sensor_alarm (
  id uuid primary key default uuidv7(),
  organization_id uuid not null references organization(id),
  source_id uuid not null references sensor_source(id),
  kind text not null check (kind in ('limit','silent')),
  opened_at timestamptz not null default now(),
  since timestamptz not null,                      -- prva meritev zunaj omejitve ali zadnja pred molkom
  peak_value numeric(5,1),
  due_id uuid references check_due(id),            -- zapadlost »izmeri ročno« alarma omejitve
  status text not null default 'open' check (status in ('open','closed')),
  closed_at timestamptz,
  close_reason text check (close_reason in ('recovered','acknowledged','source_archived')),
  close_note text check (length(close_note) between 3 and 300),
  closed_by uuid references app_user(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status = 'closed') = (closed_at is not null and close_reason is not null)),
  check (close_reason <> 'acknowledged' or close_note is not null)
);
create unique index sensor_alarm_one_open on sensor_alarm (source_id, kind) where status = 'open';
create trigger zz_bump_updated_at before update on sensor_alarm for each row execute function ov_bump_updated_at();
```

### Povezave GDPR (W0)

- `ART15_TABLES` dobi `notification_pref`, `notification` (prek povezanega računa `app_user.person_id`; zadeva, vrsta, stanje, čas; telesa so iz izvoza izpuščena, ker opisujejo obrat in ne osebe).
- `sync_receipt` vsebuje `user_id` in ID naprave; je operativen, se nanaša na račune namesto oseb in se očisti po 30 dneh; test pokritosti GDPR ga navaja kot »podatki računa, čiščeni«.
- `finding.responsible` je prosto besedilo; izvoz po členu 15 ne išče po prostem besedilu (isto pravilo kot pri `dish_version.responsible`, dokumentirano v evidenci dejavnosti obdelave).
- Anonimizacija: brez novih stolpcev osebe. Senzorski vnosi nimajo osebe. Vzdrževanje očisti `notification` po 90 dneh in `sync_receipt` po 30 dneh.

## 2. Spremembe skupne sheme in mehanizma (W0)

### Definicija predloge (`src/shared/haccp/fields.ts`)

```ts
type NotApplicable = { na: true; reason: string };          // razlog 3..200; vrednost katerega koli polja z allowNa
type Field =
  | …vrste polj haccp-core, vsako polje z vrednostjo lahko vsebuje allowNa?: boolean
  | { key: string; type: 'heading'; label: string }                                    // naslov razdelka, brez vrednosti
  | { key: string; type: 'info'; label: string; text: string /* ≤ 1000 */; imageFileId?: string };  // brez vrednosti
type TemplateDefinition = {
  …haccp-core,
  fields: Field[];             // 1..60 (prej 20); vsaj eno polje z vrednostjo
  photoOnDeviation?: boolean;  // odstopanje potrebuje correctiveAction.photoFileId
  findings?: boolean;          // samo kategorija 'audit': neuspešne vrstice preverjanja postanejo pomanjkljivosti
};
type StoredCorrectiveAction = { key?: string; text?: string; photoFileId?: string };
```

Ocena: vrednost `{ na: true, reason }` ne ustvari vrstice preverjanja in je navedena v `evaluation.notApplicable` (ključi polj). Obvezno polje z odgovorom »trifft nicht zu« šteje za odgovorjeno. `heading` in `info` se nikoli ne pojavita v `values`. `evaluate` se premakne v `src/shared/haccp/evaluate.ts` (čista funkcija, že brez strežniških uvozov); `src/server/haccp/evaluate.ts` jo znova izvozi, tako da naprava brez povezave ocenjuje z natanko isto kodo kot strežnik.

`findings: true` (ogled): rezultat vnosa je `deviation`, kadar vrstica preverjanja ni uspešna; strežnik nastavi `corrective_action = { key: 'findings', text: 'In die Mängelliste übernommen' }`, ustvari po en `finding` na neuspešno vrstico (naslov = oznaka polja, `due_on` = dan vnosa + 7 dni, lokacija in območje vnosa), zabeleži `finding.created` in **ne** ustvari vrstice `deviation`; eskalacija in PDF za pregled namesto tega bereta pomanjkljivosti.

### Urniki (`src/shared/haccp/schedule.ts`, `src/server/haccp/due.ts`)

```ts
type Schedule = …haccp-core
  | { kind: 'every_n_days'; n: number /* 2..90 */; anchor: string /* YYYY-MM-DD, prva ponovitev */ }
  | { kind: 'months'; every: 2 | 3 | 6 | 12; day: number /* 1..31, omejeno */; anchorMonth: string /* YYYY-MM */ };
```

- `every_n_days`: ponovitve `anchor + k·n`; termin `day`; `due_on` = ponovitev; okno `[ponovitev 00:00, ponovitev + n 00:00)`; ustvari se, ko `ensureDue(day)` teče kateri koli dan v oknu; ponovitev na dan zaprtja se premakne na naslednji odprti dan znotraj okna, če ga ni, ni vrstice.
- `months`: ustvari se v mesecih `m`, kjer `(months(anchorMonth → m)) mod every = 0`; termin `month`; enako okno in pravilo dneva zaprtja kot pri `monthly`.
- Lokacije: `ensureDue(db, org, day)` obišče aktivne lokacije; predloge na ravni organizacije z `site_id` null ustvarijo eno zapadlost na lokacijo; predloge na ravni naprave ustvarijo zapadlosti za dodeljene naprave vseh lokacij; dnevi zaprtja veljajo, ko je `site_id` null ali enak lokaciji zapadlosti.

### Funkcije mehanizma

| Datoteka | Sprememba |
|---|---|
| `canonical.ts`, `chain.ts` | vsebina v2 (D2); `verifyChain` uporablja `canonical_version` posamezne vrstice |
| `entries.ts` | vhod `recordEntry` dobi `siteId?`, `note?`, `capture?`, `correctiveAction.photoFileId`; določitev lokacije `due.site_id → equipment.site_id → input.siteId → privzeta lokacija`; ob `photoOnDeviation` zavrne odstopanje brez fotografije (422 `photo-required`); ustvari pomanjkljivosti za predloge ogleda; možnost `{ fromSync: { skewMs, deviceId, queuedAt } }`: preverjanje prihodnosti na `performedAt − skewMs`, zapadlost `done`/`skipped` ustvari vnos brez zapadlosti (`capture.dueConflict`), vnos brez zapadlosti za načrtovano predlogo pa se dodeli odprti ali zamujeni zapadlosti iste predloge, naprave in lokacije, katere okno vsebuje `performedAt` (`capture.matchedDue = true`) |
| `sensorEntries.ts` (novo) | `recordSensorEntry(tx, source, reading, dueId)`: prek `sensor`, brez izvajalca, `recorded_by_label = 'Fühler <name>'`, vrednosti `{ [field_key]: value }`, zavrne (vrne null), razen če je ocena `ok` |
| `findings.ts` (novo) | `createFindings(tx, entry, definition, evaluation)` |
| `due.ts` | lokacije, `every_n_days`, `months`, `origin`; `postponeDue(tx, actor, dueId, reason)`; `createOneOffDue(tx, actor, input)`; `createSensorDue(tx, source, note)`; `areaCompletionValues(definition)` |
| `forms.ts` (novo, izločeno iz `checks.ts` haccp-core) | `captureFormFor(db, org, templateId, equipmentId, lang)` z razrešenimi omejitvami in `texts` |
| `today.ts` (novo, izločeno iz `checks.ts`) | `todayFor(db, actor, day, siteId)`, uporabljeno za Danes in paket brez povezave |
| `query.ts` | `entriesInRange` dobi `siteId`, `areaId`, oznake `capture`, `note`; `haccpCounts` dobi `openFindings`, `overdueFindings`, `sensorAlarms` |

Kategorije, ki jih je mogoče prestaviti (`labels.ts` `POSTPONABLE_CATEGORIES`): `cleaning`, `pests`, `calibration`, `maintenance`, `checklist`, `audit`, `other`. Nikoli: temperatura, prejem blaga, toplotna obdelava, ohlajanje, surova jajca, olje za cvrtje, voda, vzorci, dogodek.

`areaCompletionValues(def)` vrne vrednosti za vnos ali null: vsako polje `yes_no` z `expected: true` dobi `true`, neobvezna polja drugih vrst ostanejo prazna; obvezno polje druge vrste, pravila, `findings` ali `photoOnDeviation` to preprečijo, prav tako predloga brez polja `yes_no`, ki pričakuje da.

### Paketi (`src/server/packs/common.ts`, W0)

Dve predlogi, ki ju dobi vsaka organizacija (namesti ju `installPack` za vsak paket ter enkrat ob zagonu strežnika za organizacije z zaključeno nastavitvijo, ki nimajo ključa; dodajalno, revizija `pack.installed` z akterjem »System«):

- `incident` »Vorfall melden« (kategorija `incident`, po potrebi): izbira `kind` (vse možnosti `deviation: true`: Fremdkörper, Schädlinge gesehen, Gerät ausgefallen, Ware verdorben oder verdächtig, Beschwerde eines Gastes, Sonstiges), besedilo `description` (obvezno), fotografija `photo`, predlogi korektivnih ukrepov; podlaga Uredba (ES) št. 852/2004, člen 5, odst. 2, točka e in člen 19 Uredbe (ES) št. 178/2002. Vsaka prijava je odstopanje s takojšnjim ukrepom.
- `internal_audit` »Betriebsbegehung« (kategorija `audit`, urnik `monthly` prvi dan, `findings: true`): naslovi in približno 25 točk da/ne z `expected: true` in `allowNa`, na novo napisane na podlagi Priloge II, poglavij I, II, V, VIII, IX Uredbe 852/2004 in informativnega lista BfR (stavba, čistoča, osebna higiena, shranjevanje, označevanje, odpadki, škodljivci).

### Pomožna funkcija za prevode (`src/shared/haccp/i18n.ts`, W0)

```ts
export const LANGS = ['de','en','tr','pl','ro','uk','ar'] as const;
export type Lang = (typeof LANGS)[number];
export const RTL: ReadonlySet<Lang> = new Set(['ar']);
export interface TemplateTexts {               // vse neobvezno; prisotni so samo prevedeni nizi
  name?: string; intro?: string;
  fields?: Record<string, { label?: string; help?: string; text?: string; options?: Record<string, string> }>;
  correctiveActions?: Record<string, string>;
}
/** Prevedeni nizi, katerih nemški izvirnik je enak trenutnemu nemškemu besedilu organizacije, po posameznih nizih. */
export function localizeTexts(current: TemplateDefinition & { name: string }, packGerman: (TemplateDefinition & { name: string }) | null, packTexts: TemplateTexts | null): TemplateTexts;
export function applyTexts<T extends TemplateDefinition>(def: T, texts: TemplateTexts | null): T;
```

Katalogi paketov: `src/server/packs/i18n/<lang>.ts` izvozi `Record<'<packKey>/<templateKey>', TemplateTexts>` (`common/incident`, `restaurant/chill`, …); `src/server/packs/i18n/index.ts` izvozi `packTexts(lang, packKey, templateKey)`.

## 3. Dodatki API

Vse pod `/api/v1`, sheme zod z OpenAPI `schema`, zapisi revidirani v isti transakciji. Imena shem so v skupni datoteki, navedeni v tabeli področij.

### Vnos (`checks.ts`, modul `checks`, W1)

| Metoda | Pot | Raven | Zahteva | Odgovor |
|---|---|---|---|---|
| GET | /checks/today | branje | `todayQuery` + `siteId?` | `todayView` + območja (id, ime, barva, število zaključljivih), `siteId`, lokacije, na katere lahko uporabnik preklopi |
| GET | /checks/templates/:id | branje | `captureQuery` + `lang?` | `captureForm` + `texts` |
| POST | /checks/entries | pisanje | `entryCreate` + `note?`, `siteId?`, `correctiveAction.photoFileId?` | `entry`; 422 `photo-required` |
| POST | /checks/due/:id/postpone | pisanje plan ali deviations | `duePostpone` (reason) | `due`; 409 `not-postponable`, `already-postponed` |
| POST | /checks/due | pisanje plan ali deviations | `dueCreate` (templateId, equipmentId?, siteId?, dueOn ≤ today+365, time?, note?) | `due` (201) |
| POST | /checks/areas/:id/complete | pisanje | `areaComplete` (performer?) | `areaCompleteResult` (zabeleženo, preskočeno z razlogom) |
| PATCH | /checks/me/language | pisanje (lastna povezana oseba) | `languageSet` (language) | 204 |

`POST /checks/files` se pridruži `IDEMPOTENT_ROUTES` (nalaganje fotografije iz čakalne vrste se ponavlja z istim ključem). Zaključek območja poteka v eni transakciji: vsaka primerna odprta današnja zapadlost območja dobi vnos s pričakovanimi odgovori; neprimerne zapadlosti so navedene kot preskočene; poleg dogodkov `check.recorded` se zabeleži `due.area_completed` (območje, število).

### Sinhronizacija brez povezave (`sync.ts`, modul `checks`, W2)

| Metoda | Pot | Raven | Zahteva | Odgovor |
|---|---|---|---|---|
| GET | /sync/bundle | branje | `bundleQuery` (siteId?, langs?) | `offlineBundle` |
| POST | /sync/entries | pisanje | `syncRequest` | `syncResponse` |
| POST | /sync/discarded | pisanje + odobritelj | `syncDiscard` | 204 |
| GET | /manifest.webmanifest (zunaj `/api`, `manifest.ts`) | javno | – | manifest spletne aplikacije iz `src/shared/brand.ts` |

`offlineBundle = { generatedAt, serverNow, siteId, lateGraceMinutes, sites, areas, equipment, closedDays (naslednjih 7 dni), today: todayView za danes in jutri, forms: captureForm[] (vsaka aktivna predloga × dodeljena naprava lokacije, vključno s predlogami po potrebi in dogodki), texts: { [lang]: { [formKey]: TemplateTexts } }, performers: [{ id, displayName, initials, hasPin, locked, preferredLanguage }] }`. Brez dokazil osebja, telefonskih številk in e-poštnih naslovov.

`syncRequest`:

```ts
{ deviceId: string;              // ^[A-Za-z0-9-]{8,64}$, naključno na namestitev
  deviceNow: string;             // ura naprave ob pošiljanju, ISO 8601
  items: Array<{                 // 1..50, naprava najprej pošlje najstarejši performedAt
    clientId: string;            // uuid, ustvarjen ob vnosu, stalen pri ponovitvah
    kind: 'entry' | 'skip';
    queuedAt: string;            // ura naprave ob vnosu
    entry?: EntryCreate & { note?: string; siteId?: string };   // polja fotografij vsebujejo prej naložene ID-je datotek
    skip?: { dueId: string; reason: string };
    performer?: { personId: string; pin: string };               // samo računi postaj
  }> }
```

`syncResponse = { serverNow, clockSkewMs, results: [{ clientId, status: 'recorded' | 'duplicate' | 'obsolete' | 'conflict', entryId?, code?, detail? }] }`.

Pravila strežnika za vsak element v lastni transakciji, po vrstnem redu zahteve:

1. `sync_receipt` za `clientId` obstaja → `duplicate` s shranjenim ID-jem vnosa (ponovitve so varne).
2. `clockSkewMs = deviceNow − čas prejema strežnika`. Shrani se pri vsakem vnosu brez povezave; `|skew| > 120 000` vnos označi »Gerätezeit weicht ab«. `performedAt` se shrani tako, kot je poslan (čas naprave). Pravilo prihodnjega časa (5 min) se uporablja za `performedAt − clockSkewMs`; 30-dnevno pravilo za poslani `performedAt`.
3. Izvajalec: osebni račun → povezana oseba (brez PIN). Postaja → obvezen `performer`; PIN se z `verifyPin` preveri enkrat za vsak par `(personId, pin)` na zahtevo (en neuspešen par šteje enkrat pri zaklepu); napačen ali zaklenjen PIN da `conflict` `pin-invalid` / `pin-locked` za vse elemente para; arhivirana ali neaktivna oseba da `conflict` `performer-inactive`.
4. `recordEntry(…, { fromSync })` s `capture = { mode: 'offline', deviceId, queuedAt, clockSkewMs, matchedDue?, dueConflict? }`. Zapadlost, ki je že `done` ali `skipped`, ne blokira: meritev se zabeleži brez zapadlosti. Različice predlog: uporabi se različica, veljavna ob `performedAt` (najnovejša, ustvarjena pred tem).
5. `kind: 'skip'`: zapadlost `open`/`missed` → preskočena kot v haccp-core; zapadlost `done`/`skipped` → `obsolete`.
6. Težave validacije, ki jih mora oseba popraviti (`corrective-action-required`, `photo-required`, `performed-in-future`, `performed-too-old`, `due-not-found`) → `conflict` s kodo težave.
7. `recorded` in `obsolete` zapišeta `sync_receipt`; spori ga ne, zato je mogoče element po popravku znova poslati.

`syncDiscard = { deviceId, clientId, reason (3..300), summary: { kind, templateId, equipmentId?, performedAt, values, performerPersonId? }, approver?: { personId, pin } }`: dovoljeno, kadar ima akter `deviations:write` ali postaja pošlje `approver`, katerega oseba ima vlogo v kuhinji `owner` ali `kitchen_lead` in veljavni PIN. Zapiše `sync_receipt` s stanjem `discarded` in revizijo `sync.discarded` z `summary` kot razliko, tako da vsebina ostane v revizijskem dnevniku.

### Lokacije, območja, postaje (`sites.ts`, modul `plan`, postaje `settings`, W4)

GET/POST /sites, PATCH /sites/:id (If-Match), POST /sites/:id/archive (409 `last-site`, 409 `site-in-use`, dokler so dodeljene aktivne naprave); GET /areas?siteId, POST /areas, PATCH /areas/:id (If-Match), POST /areas/:id/archive (napravam in predlogam območja se dodelitev območja odstrani); GET /stations (branje settings: računi postaj s profilom), PUT /stations/:userId (pisanje settings, `stationProfile`: siteId, defaultLanguage, languages).

### Dodatki načrta (`plan.ts`, modul `plan`, W4)

`equipmentCreate|Patch` dobita `siteId`, `areaId`; `templateCreate|Patch` dobita `siteId`, `areaId`; `closedDayCreate` dobi `siteId`; vrste urnikov kot v §2; definicije predlog z novimi vrstami polj in oznakami.
POST /plan/templates/:id/copy (`templateCopy`: name, siteId?) → nova predloga, različica 1 = trenutna definicija, brez dodeljenih naprav, `pack_key` null, revizija `template.copied`. POST /plan/equipment/:id/copy (`equipmentCopy`: name?, siteId?, areaId?) → nova naprava z enako vrsto, profilom in dodelitvami predlog ("Kühlschrank 1 (Kopie)"), revizija `equipment.copied`. GET/PATCH /plan/settings dobita `defaultSiteId`.

### Evidenca, odstopanja, pomanjkljivosti (`record.ts`, `deviations.ts`, `findings.ts`, W5)

| Metoda | Pot | Modul, raven | Zahteva | Odgovor |
|---|---|---|---|---|
| GET | /record/entries | checks branje | + `siteId`, `areaId`, `capture` (online/offline/sensor), `clockSkew` | `entryList` z oznakami in opombo |
| GET | /record/entries/:id/pdf | checks branje | – | PDF enega vnosa (A4 pokončno) |
| GET | /record/series | checks branje | `seriesQuery` (equipmentId, from, to ≤ 92 dni) | `series` (točke vnosov, meritve senzorjev, pas omejitve, vrzeli) |
| GET | /deviations | deviations branje | + `kind` (check/incident/all), `siteId` | `deviationList` |
| GET | /findings | deviations branje | `findingListQuery` (status, siteId, overdue, cursor) | `findingList` |
| GET | /findings/:id | deviations branje | – | `findingDetail` (z vnosom) |
| PATCH | /findings/:id | deviations pisanje (If-Match) | `findingPatch` (responsible, dueOn, note) | `findingDetail` |
| POST | /findings/:id/close | deviations pisanje | `findingClose` (note) | `findingDetail` |

### Izvoz (`exports.ts`, `inspect.ts`, W6)

`inspectionExportRequest`, `csvExportQuery`, `inspectorLinkCreate` dobijo `siteId?` (null = vse lokacije, en razdelek na lokacijo). Novo: GET /exports/checks.xlsx (ista poizvedba kot CSV, en list, tipizirane številske in datumske celice, zapisuje `src/server/haccp-export/xlsx.ts` z `node:zlib`, v testih prebere `src/shared/xlsx.ts`); GET /exports/blank-form.pdf (`blankFormQuery`: templateId, equipmentIds?, from, days 1..31) → prazen obrazec za tisk.
Prenos XLSX se zabeleži kot `export.csv` z `format: 'xlsx'`; prazen obrazec nima podatkov in se ne revidira. PDF za pregled doda oznake »offline erfasst«, »Fühler«, »Gerätezeit weicht ab (±n min)«, prestavljene zapadlosti z razlogom, enkratne in senzorske zapadlosti, razdelke dogodkov, pomanjkljivosti (odprte, zaključene, odprte ob koncu obdobja), alarme senzorjev in stolpec opombe. CSV in XLSX dodata stolpce `Standort`, `Bereich`, `Bemerkung`, `Erfassung`, `Gerätezeit-Abweichung (min)`.

### Obvestila (`notify.ts`, W3)

| Metoda | Pot | Raven | Zahteva | Odgovor |
|---|---|---|---|---|
| GET | /notify/prefs | prijavljen, ni postaja | – | `notifyPrefs` (email, vrste z enabled in default) |
| PUT | /notify/prefs | prijavljen, ni postaja | `notifyPrefsSet` | `notifyPrefs`; revizija `notification_pref.updated` |
| POST | /notify/test | prijavljen, ni postaja, 3 na uro | – | 202 |
| GET | /notify/settings | plan branje | – | `notifySettings` (dailyReportTime, reminderMinutes, escalationHours, mailPaused) |
| PATCH | /notify/settings | plan pisanje (If-Match) | `notifySettingsPatch` | `notifySettings`; revizija `haccp_settings.updated` |
| GET | /notify/outbox | plan pisanje | `outboxQuery` | zadnjih 100 obvestil brez vsebine |
| POST | /notify/unsubscribe | javno, omejena pogostost | `{ token }` | 204 |

### Senzorji (`sensors.ts`, modul `plan`; `ingest.ts`, žeton; W3)

GET /sensors (viri z zadnjo vrednostjo, zadnjo zaznavo, odprtimi alarmi), POST /sensors (`sensorCreate`: name, equipmentId, templateId, fieldKey, alarmAfterMinutes, silenceMinutes → `sensorCreated` z enkrat prikazanim žetonom), PATCH /sensors/:id (If-Match), POST /sensors/:id/rotate-token (žeton enkrat), POST /sensors/:id/archive (odprte alarme zaključi z `source_archived`), GET /sensors/:id/readings (from, to ≤ 31 dni), GET /sensors/alarms (status), POST /sensors/alarms/:id/close (`alarmClose`: note) → `acknowledged`. Ustvarjanje vira zavrne predlogo z obveznimi polji vrednosti poleg `fieldKey` ali `fieldKey`, ki ni temperaturno polje (422 `template-not-sensor-ready`).

### Spremenjene poti ogrodja (W0)

`GET /auth/me` doda `staffLanguage` (želeni jezik povezane osebe ali null) in `stationProfile` (siteId, defaultLanguage, languages) za račune postaj. `GET /overview/counts` doda `openFindings`, `overdueFindings`, `sensorAlarms`. `filePatch` v `src/server/routes/documents.ts` dobi `validUntil` (W3).

## 4. Pogodba sprejema meritev

```
POST /api/v1/ingest/readings
Authorization: Bearer ohs_<prefix8>_<secret43>      (žeton enega senzorskega vira; prikazan enkrat)
Content-Type: application/json                      (≤ 256 KB)
{ "readings": [ { "at": "2026-12-15T06:55:00+01:00", "value": 4.3 }, … ] }   // 1..500
```

- `at`: ISO 8601 z odmikom ali `Z`; sprejeto znotraj `[now − 7 days, now + 5 min]`. `value`: °C, −50…300, zaokroženo na eno decimalko. Polja za enoto ni: vir je nastavljen na °C.
- 202 `{ "accepted": n, "duplicates": n, "rejected": [ { "index": i, "code": "at-in-future" | "at-too-old" | "value-out-of-range" } ] }`. Meritev z enakim `at` za vir je dvojnik (enolični ključ), zato lahko prehod znova pošlje celoten medpomnilnik.
- 401 `invalid-token` za neznan, zamenjan ali arhiviran vir; 413 za večje telo; 429 po 120 zahtevah na minuto na žeton. Brez seje, piškotka ali CSRF; pot je izvzeta iz avtentikacije seje in v OpenAPI navedena z oznako `ingest` in shemo bearer.
- Obdelava, sinhrono v zahtevi po shranitvi meritev (`src/server/sensors/process.ts`):
  1. `last_seen_at`, `last_value` se posodobita; odprti alarm `silent` se zaključi kot `recovered`.
  2. Samodejni vnos: za vsako novo meritev po času odprta zapadlost `open` z `origin = 'plan'` za predlogo in napravo vira, katere okno vsebuje `at`, dobi vnos prek `recordSensorEntry`, če je vrednost znotraj razrešene omejitve (obvelja prva ustrezna meritev). Zunaj omejitve → brez vnosa; zapadlost ostane odprta za osebo.
  3. Alarm omejitve: ko so vse meritve vira v `[latest − alarm_after_minutes, latest]` zunaj omejitve, je prva meritev tega niza stara vsaj `alarm_after_minutes` in ni odprtega alarma omejitve: odpri `sensor_alarm` (vrsta `limit`, `since`, `peak_value`), ustvari zapadlost z izvorom `sensor` za predlogo in napravo (termin = trenutni lokalni HH:MM, okno 120 minut, opomba »Fühler meldet 9,4 °C seit 35 Minuten – bitte von Hand messen«), dodaj obvestila `sensor_alarm` v čakalno vrsto in zabeleži `sensor_alarm.opened` (akter »Fühler <name>«).
  4. Obnovitev: odprti alarm omejitve se zaključi kot `recovered`, ko je meritev spet znotraj omejitve in je njegova zapadlost `done`; ročni vnos je šel skozi običajni postopek odstopanja.
- Molk: zanka obvestil odpre alarm `silent` z obvestilom, ko aktivni vir `silence_minutes` nima meritve (in lokacija nima dneva zaprtja); zaključi se z naslednjo meritvijo.
- Privzeta zakasnitev alarma 30 minut pokrije cikle odtaljevanja in odpiranje vrat; lastnik lahko nastavi od 5 do 240.

## 5. Zasnova dela brez povezave (W2, uporablja W1)

### Storitveni delavec (`src/web/public/sw.js`, na `/sw.js`, obseg `/`)

- Registriran iz `src/web/main.tsx` (W0) samo v produkcijskih gradnjah in samo prek HTTPS ali localhost.
- Predpomnilnik `ohaccp-shell-v1`: ob namestitvi `/` (lupina aplikacije `index.html`); ob zahtevi:
  - navigacijske zahteve: najprej omrežje s časovno omejitvijo 4 sekunde, sicer predpomnjena lupina;
  - GET `/assets/*` istega izvora (zgoščena imena Vite) in pisave: najprej predpomnilnik, shranjevanje ob prvi uporabi; največ 300 vnosov, najstarejši se odstranijo najprej;
  - vse pod `/api/` in `/pruefung/`: nikoli v predpomnilnik, zahteve se posredujejo naprej;
  - druge zahteve: posredujejo se naprej.
- Nova različica: `skipWaiting` šele, ko stran pošlje `ready-to-update`, kar stori pri prazni čakalni vrsti; sicer po naslednji uspešni sinhronizaciji pokaže »Neue Version – neu laden«.
- Manifest iz `GET /manifest.webmanifest` (ime, kratko ime, barva teme, `start_url: '/'`, `display: standalone`, ikone iz datotek znamke); `src/web/index.html` ga poveže (W0).

### Shramba naprave (`src/web/offline/`, baza IndexedDB `openhaccp`, različica 1)

| Shramba | Ključ | Vsebina |
|---|---|---|
| `bundle` | `<orgId>:<siteId>` | zadnji `offlineBundle` s `fetchedAt` |
| `queue` | `clientId` | `{ clientId, orgId, userId, kind, queuedAt, performedAt, entry?, skip?, performer?: { personId, pinCipher, iv }, photos: [{ fieldKey, blobId, fileId? }], state: 'pending' \| 'sending' \| 'conflict', attempts, lastError?: { code, detail }, summary: { templateName, equipmentName, performerName } }` |
| `blobs` | `blobId` | fotografija `Blob` (JPEG, plošča vnosa jo pred shranitvijo zmanjša na največ 1600 px) |
| `meta` | ključ | `deviceId` (naključen, enkrat ustvarjen), `deviceKey` (neizvozljiv `CryptoKey` AES-GCM 256), `lastSyncAt`, `clockSkewMs` |

- Omejitve: največ 500 elementov v čakalni vrsti in 150 MB fotografij; vnos prek omejitve zavrne z »Speicher voll – bitte online gehen«. Najstarejši čakajoči element, starejši od 24 ur, pokaže opozorilno pasico; starejši od 25 dni rdečo (strežnik po 30 dneh zavrne).
- `src/web/offline/index.ts` (vmesnik W0, izvedba W2):

```ts
export interface SubmitResult { state: 'sent'; entry: Entry } | { state: 'queued'; clientId: string }
export function submitEntry(input: EntryCreate & { note?: string; siteId?: string }, opts: { performer?: { personId: string; pin: string }; photos?: { fieldKey: string; blob: Blob }[] }): Promise<SubmitResult>;
export function submitSkip(dueId: string, reason: string, performer?: { personId: string; pin: string }): Promise<SubmitResult>;
export function loadToday(siteId?: string): Promise<TodayView & { fromBundle: boolean }>;
export function loadCaptureForm(templateId: string, equipmentId: string | null, lang: Lang): Promise<CaptureForm & { fromBundle: boolean }>;
export function loadPerformers(): Promise<PerformerList>;
export function useSyncState(): { online: boolean; pending: number; conflicts: number; lastSyncAt: string | null; oldestPendingAt: string | null };
export function useConflicts(): { items: QueueItemView[]; resend(clientId: string, performer?: { personId: string; pin: string }): Promise<void>; discard(clientId: string, reason: string, approver?: { personId: string; pin: string }): Promise<void> };
```

`submitEntry` najprej poskusi omrežje (spletna pot haccp-core, `Idempotency-Key = clientId`); ob omrežni napaki ali prekoračitvi časa (8 s) vnos postavi v čakalno vrsto. Odgovor strežnika (2xx ali 4xx) nikoli ne gre v čakalno vrsto: 4xx se takoj prikaže kot v haccp-core.

### Zanka sinhronizacije

Zažene se ob `online`, zagonu aplikacije, vsakih 60 sekund, dokler elementi čakajo, in pred odjavo. Najprej naloži fotografije (`POST /checks/files` z `Idempotency-Key = blobId`), doda ID-je datotek v vrednosti, nato pošlje do 50 elementov na zahtevo po vrstnem redu `performedAt`. Rezultati: `recorded`/`duplicate`/`obsolete` → odstrani element, podatke fotografij in šifrirani PIN; `conflict` → `state = 'conflict'` s kodo, prikazano na seznamu sporov; HTTP 401 → ustavi in zahteva prijavo (elementi čakajo istega uporabnika); 5xx ali omrežje → zamik 1, 2, 5, 10 minut. Strežnikov `clockSkewMs` se shrani; nad 2 minutama Danes pokaže »Uhr des Geräts prüfen«.

### Pravila sporov (povzetek)

| Položaj | Rezultat |
|---|---|
| Isti element poslan dvakrat | `duplicate`, nič novega |
| Zapadlost medtem opravljena na drugi napravi | shranjeno brez zapadlosti, oznaka `dueConflict: done`; obe meritvi sta evidentirani |
| Zapadlost medtem preskočena | shranjeno brez zapadlosti, oznaka `dueConflict: skipped` |
| Preskok v vrsti, zapadlost medtem opravljena | `obsolete`, element odstranjen |
| Vnos brez zapadlosti za načrtovano predlogo | dodeljen odprti ali zamujeni zapadlosti, katere okno vsebuje `performedAt` |
| Različica predloge se je medtem spremenila | ocenjena po različici, veljavni ob `performedAt`; trenutno razrešene omejitve ne veljajo za starejše vnose |
| Napačni ali zaklenjeni PIN | `conflict`; oseba znova izbere ime, vnese PIN in element se znova pošlje |
| Oseba medtem arhivirana | `conflict` `performer-inactive`; vodja zavrže z razlogom (revizija) |
| Starejše od 30 dni | `conflict` `performed-too-old`; samo zavrženje z razlogom |
| Ura naprave odstopa več kot 2 minuti | shranjeno, oznaka »Gerätezeit weicht ab«, odstopanje shranjeno v zgoščeni vrednosti |

### PIN brez povezave

Naprava nikoli ne shranjuje ali preverja zgoščenih vrednosti kod PIN. Na postaji oseba izbere ime in vnese PIN kot pri spletni uporabi; PIN se šifrira z neizvozljivim ključem naprave (AES-GCM, naključni IV) in shrani samo v tem elementu čakalne vrste ter odstrani po dokončnem rezultatu. Plošča vnosa brez povezave pravi »PIN wird beim Senden geprüft«. Strežnik ob sinhronizaciji preveri običajni zaklep (pravilo 3). Zaklenjene osebe v paketu so tudi brez povezave prikazane kot zaklenjene. Osebni računi ne potrebujejo PIN; njihovi elementi vsebujejo `userId` in pošlje jih lahko samo seja tega uporabnika.

### Odjava

Odjava s čakajočimi elementi najprej predlaga sinhronizacijo; če ne uspe, odjava ohrani čakalno vrsto (šifrirane kode PIN, vrednosti), izbriše pa paket (imena osebja). Elementi se pošljejo po naslednji prijavi istega računa.

## 6. Pristop k prevajanju (izvajalno okolje W0, povezave W1, katalogi W2)

- Izvajalno okolje `src/web/i18n/index.ts` (W0): `I18nProvider lang`, `useT()` vrne `t(key, vars)`, nadomestni jezik `lang → de`, ovoj `<CaptureScope lang>`, ki `lang` in `dir` (`rtl` za `ar`) nastavi samo na svojem elementu, `formatValue(lang, n, decimals)` z `Intl.NumberFormat(lang + '-u-nu-latn')` (povsod latinske števke, natančne temperature) in razčlenjevalnik, ki sprejema vejico in piko.
- Katalogi: `src/web/i18n/de.ts` je izvor (`export const de = { 'capture.save': 'Speichern', … } as const`, `type Key = keyof typeof de`); `en.ts`, `tr.ts`, `pl.ts`, `ro.ts`, `uk.ts`, `ar.ts` izvozijo `Partial<Record<Key, string>>`. Skupine ključev: `today.*`, `capture.*`, `field.*`, `round.*`, `area.*`, `station.*`, `pin.*`, `offline.*`, `sync.*`, `conflict.*`, `incident.*`, `language.*`, `problem.<code>` (vsaka koda težave, ki jo lahko prejme vnos). W0 napiše `de.ts` z vsemi nizi vmesnika vnosa haccp-core in ključi drugega vala s tega seznama; W1 lahko doda ključe; W7 odpravi vrzeli za uspeh testa popolnosti.
- Izbira jezika:
  - Osebni račun: `preferred_language` povezane osebe, sicer `de`. Gumb jezika na strani Danes preklopi jezik naprave (`localStorage ohaccp.lang`) in ponudi »Als meine Sprache speichern« (`PATCH /checks/me/language`).
  - Postaja: `station_profile.default_language`; gumb jezika ponuja `station_profile.languages`. Po izbiri osebe pri izvajalcih plošča vnosa uporablja njen `preferredLanguage` do shranitve ali 60 sekund brez vnosa, nato se vrne jezik postaje.
  - Zasloni lastnika se ne spremenijo.
- Besedila predlog: `GET /checks/templates/:id?lang=` in paket brez povezave vrneta `texts` iz `localizeTexts`.
- Desno proti levi: samo znotraj `CaptureScope`; CSS vnosa uporablja logične lastnosti (`margin-inline-start`, `inset-inline`, `text-align: start`); smerne ikone dobijo `.dir-icon` (zrcaljene pod `[dir=rtl]`); številke, temperature, ure in omejitve so obdane z `<bdi dir="ltr">`.
- Strežniške težave ohranijo nemške naslove; vnos preslika identifikatorje `type` v `problem.<code>`, neznane kode pokažejo nemški naslov.
- Kakovost: katalogi in besedila paketov so na novo napisani za kuhinjsko osebje (kratki stavki, ustrezniki tikanja, brez idiomov); odprto vprašanje 2 zahteva pregled maternih govorcev pred izdajo.

## 7. Pravila opomnikov in eskalacije (W3)

Prejemniki so aktivni računi (`app_user`) z e-poštnim naslovom, ki niso izključno računi postaje. Brez vrstice `notification_pref` vrsta uporablja privzeto nastavitev:

| Vrsta | Privzeto vključeno za | Vsebina | Sprožilec | Ključ za odpravo dvojnikov |
|---|---|---|---|---|
| `deviation_alert` | `deviations:write` | predloga, naprava, vrednost, omejitev, ukrep, povezava | odstopanje ustvarjeno (in še odprto) v zadnjih 24 h | `deviation:<id>` |
| `due_reminder` | `deviations:write` | odprte zapadlosti istega konca okna, po lokaciji | `window_end` znotraj `(now, now + reminder_minutes]`, okno ≤ 24 h, stanje `open` | `reminder:<siteId>:<window_end>` |
| `daily_report` | `deviations:write` | po lokaciji: opravljeno, pozno, zamujeno, preskočeno, odprto; odprta in še odprta odstopanja; zapadle ali zamujene pomanjkljivosti; dokazila osebja, ki zapadejo v 14 dneh (začetnice); dokumenti, ki potečejo v 30 dneh; alarmi senzorjev | lokalni čas ≥ `daily_report_time`, enkrat na lokalni datum; brez pošiljanja, kadar imajo vse lokacije dan zaprtja in ni nič odprtega ali novega | `daily:<YYYY-MM-DD>` |
| `escalation` | stopnja 1: `deviations:write` in vklopljena `escalation`; stopnja 2: vgrajena vloga lastnika | odprta odstopanja in zamujene pomanjkljivosti | stopnja 1: odstopanje odprto ≥ `escalation_hours` ali pomanjkljivost `due_on` < danes; stopnja 2: odprto ≥ 2 × `escalation_hours` (pomanjkljivost: zamuda ≥ `escalation_hours`) | `esc1:<id>`, `esc2:<id>` |
| `sensor_alarm` | `deviations:write` | vir, naprava, vrednost, od kdaj, povezava | odprt alarm (omejitev ali molk) | `alarm:<alarmId>` |
| `document_expiry` | `documents:write` | ime datoteke, mapa, veljavnost do | `valid_until = today + 30` in `valid_until = today`, ob času poročila | `doc30:<fileId>`, `doc0:<fileId>` |

Urnik opravil (`src/server/index.ts`, W0 poveže, W3 dopolni `src/server/notify/`):

- Vsakih 5 minut: `runNotifications(db, now)` → za vsako organizacijo, ki ni predstavitvena, zberi zgornje sprožilce po vrstnem redu (obvestila o odstopanjih, molk senzorjev, opomniki, eskalacije, ob času poročila dnevno poročilo in potek dokumentov), vstavi vrstice `on conflict do nothing` po ključu za odpravo dvojnikov; nato `sendNotifications(db)`.
- `sendNotifications`: prevzame čakajoče vrstice z `for update skip locked` (prevzem, starejši od 10 minut, šteje za prekinjen), preskoči organizacije z `mail_paused_reason` (vrstice ostanejo v vrsti), pošlje z `mailer()` in `senderOf(org)`, ponovi trikrat po 5, 15 in 60 minutah, nato `failed`. Vrstica, katere uporabnik je izgubil pravico ali e-poštni naslov, postane `skipped`.
- Urno vzdrževanje: izbriši obvestila, starejša od 90 dni, in potrdila sinhronizacije, starejša od 30 dni.
- Vsaka e-pošta ima telo z navadnim besedilom in `textToHtml`, povezavo v aplikacijo in povezavo za odjavo `/benachrichtigungen/abmelden?t=<notificationId>.<mac>` (mac = `blindIndex('notify:' + id)`), ki za ta račun izklopi to vrsto (`POST /notify/unsubscribe`, revizija `notification_pref.updated` z akterjem »Abmeldelink«).
- Časi uporabljajo časovni pas organizacije; sprememba poletnega časa prek `zonedInstant` mehanizma.

## 8. Izvedbena področja

W0 poteka samostojno. W1–W6 po W0 potekajo vzporedno, vsako v svojem delovnem drevesu git, in urejajo samo svoje datoteke. W7 poteka samostojno na koncu. »Pripada« pomeni izključni dostop za pisanje med vzporedno fazo; vsako področje lahko bere vse. Potrebno spremembo drugje področje zapiše v `HANDOFF-<lane>.md` za W7.

| Področje | Pripadajoče datoteke in mape | Spletne poti, ki jih izpolni | API, ki ga izpolni |
|---|---|---|---|
| W0 Temelji (samostojno, lahko spreminja obstoječe datoteke, ki jih mora prilagoditi) | `migrations/0008_haccp_sites.sql` … `0012_haccp_sensors.sql`; `src/server/db.ts`, `policy.ts`, `app.ts`, `index.ts`; `src/server/haccp/**` (`canonical.ts`, `chain.ts`, `entries.ts`, `due.ts`, `query.ts`, `evaluate.ts`, novi `forms.ts`, `today.ts`, `sensorEntries.ts`, `findings.ts`); `src/server/packs/common.ts`, `src/server/packs/install.ts`, `src/server/packs/index.ts`; `src/server/routes/access.ts`, `privacy.ts`, `src/server/gdpr/service.ts`, `src/server/http/idempotency.ts`; `src/shared/access.ts`, `auth.ts`, `webhooks.ts`, `src/shared/haccp/{fields,labels,format,schedule,evaluate,i18n}.ts`; `src/web/App.tsx`, `src/web/main.tsx`, `src/web/index.html`, `src/web/lib/nav.ts`, `src/web/lib/waiting.ts`, `src/web/i18n/index.ts`, `src/web/pages/settings/SettingsLayout.tsx`; prve različice vseh spodnjih datotek področij, potrebnih za registracijo; `tests/haccp/fixtures.ts`, `tests/haccp/wave2-engine.test.ts`, `tests/haccp/wave2-foundation.test.ts`; `e2e/20-a11y.spec.ts` | nadomestne strani v `notify/`, `sensors/`, `stations/` | ogrodja v `sync.ts`, `sites.ts`, `findings.ts`, `notify.ts`, `sensors.ts`, `ingest.ts`, `manifest.ts`; imena shem, dodana v obstoječe skupne datoteke področij |
| W1 Vnos | `src/server/routes/haccp/checks.ts`, `src/shared/haccp/checks.ts`, `src/web/pages/haccp/capture/**`, `src/web/i18n/de.ts`, `tests/haccp/capture-wave2.test.ts`, `tests/haccp/due-actions.test.ts`, `e2e/51-capture-wave2.spec.ts` | `/` (Danes s preklopom lokacije, območji, zaključkom območja, prestavitvijo, enkratno zapadlostjo, gumbom dogodka, obhodom), plošča vnosa (opomba, ne velja, naslov, informacija, fotografija ob odstopanju, jezik, RTL) | /checks/** dodatki |
| W2 Teren: brez povezave + jeziki | `src/web/offline/**`, `src/web/public/sw.js`, `src/server/routes/haccp/sync.ts`, `src/server/routes/manifest.ts`, `src/shared/haccp/sync.ts`, `src/web/i18n/{en,tr,pl,ro,uk,ar}.ts`, `src/server/packs/i18n/**`, `tests/haccp/sync.test.ts`, `tests/haccp/offline-queue.test.ts`, `tests/haccp/i18n.test.ts` | – (strani W1 uporabljajo prek `src/web/offline/index.ts`) | /sync/**, /manifest.webmanifest |
| W3 Opozorila: obvestila, senzorji, veljavnost dokumentov | `src/server/notify/**`, `src/server/sensors/**`, `src/server/routes/haccp/notify.ts`, `src/server/routes/haccp/sensors.ts`, `src/server/routes/haccp/ingest.ts`, `src/shared/haccp/notify.ts`, `src/shared/haccp/sensors.ts`, `src/web/pages/haccp/notify/**`, `src/web/pages/haccp/sensors/**`, `src/server/routes/documents.ts`, `src/shared/documents.ts`, `src/web/pages/Documents.tsx`, `tests/haccp/notify.test.ts`, `tests/haccp/sensors.test.ts`, `tests/haccp/ingest.test.ts`, `tests/haccp/document-validity.test.ts`, `e2e/53-notify.spec.ts`, `e2e/54-sensors.spec.ts` | `/einstellungen/benachrichtigungen`, `/benachrichtigungen/abmelden`, `/sensoren/:id?`, Dokumente (gültig bis) | /notify/**, /sensors/**, /ingest/** |
| W4 Načrt in lokacije | `src/server/routes/haccp/plan.ts`, `src/server/routes/haccp/sites.ts`, `src/shared/haccp/plan.ts`, `src/shared/haccp/sites.ts`, `src/web/pages/haccp/plan/**`, `src/web/pages/haccp/stations/**`, `tests/haccp/plan-wave2.test.ts`, `tests/haccp/sites.test.ts`, `e2e/55-plan-wave2.spec.ts` | `/plan/*` (lokacije, območja, naprave in predloge z lokacijo in območjem, kopiranje, urejevalnik urnika in polj), `/einstellungen/stationen` | /plan/** dodatki, /sites/**, /areas/**, /stations/** |
| W5 Evidenca in odstopanja | `src/server/routes/haccp/record.ts`, `src/server/routes/haccp/deviations.ts`, `src/server/routes/haccp/findings.ts`, `src/server/pdf/entry.ts`, `src/shared/haccp/record.ts`, `src/shared/haccp/deviations.ts`, `src/shared/haccp/findings.ts`, `src/web/pages/haccp/record/**`, `src/web/pages/haccp/deviations/**`, `tests/haccp/record-wave2.test.ts`, `tests/haccp/findings.test.ts`, `tests/haccp/entry-pdf.test.ts`, `e2e/56-findings.spec.ts` | `/protokoll/:id?` (lokacija, oznake, opomba, graf, PDF vnosa), `/abweichungen/:id?` (filter vrste, dogodki, zavihek pomanjkljivosti) | /record/** dodatki, /deviations/** dodatki, /findings/** |
| W6 Export | `src/server/routes/haccp/exports.ts`, `src/server/routes/haccp/inspect.ts`, `src/server/pdf/inspection.ts`, `src/server/pdf/blank-form.ts`, `src/server/haccp-export/**`, `src/shared/haccp/exports.ts`, `src/web/pages/haccp/export/**`, `src/web/pages/haccp/inspect/**`, `tests/haccp/export-wave2.test.ts`, `tests/haccp/blank-form.test.ts`, `e2e/57-export-wave2.spec.ts` | `/export` (lokacija, XLSX, papirni obrazec), `/pruefung/:token` (obseg lokacije, oznake) | /exports/** dodatki, /inspect/** |
| W7 Integracija (samostojno) | vse; doda `e2e/58-offline.spec.ts`, `e2e/59-wave2-happy-path.spec.ts` | – | – |

Samo za branje za W1–W6: mehanizem (`src/server/haccp/**`), `src/shared/haccp/{fields,labels,format,schedule,evaluate,i18n}.ts`, `src/web/i18n/index.ts`, `src/server/packs/{common,install,index}.ts`, migracije, `db.ts`, `policy.ts`, `app.ts`, `index.ts`, `App.tsx`, `main.tsx`, `nav.ts`, `Shell.tsx`, `SettingsLayout.tsx`, `tests/helpers.ts`, `tests/haccp/fixtures.ts`, ogrodje (`src/web/components/**`, `src/web/styles/**`, `src/web/lib/**`, `src/server/http/**`, `src/server/mail/**`, `src/server/pdf/{brand,letter,table}.ts`) in vse datoteke področij haccp-core, ki niso navedene zgoraj (poti in strani ekipe, dobaviteljev, alergenov, koncepta in paketov ter datoteke paketov sedmih vrst obratov).

Pogodbe med področji, ki jih določi W0, da področjem ni treba čakati drug na drugega:

- W1 kliče samo funkcije `src/web/offline/index.ts` (W0 jih napiše kot različice samo za splet prek `api()`; W2 zamenja telesa, nikoli podpisov).
- W1 kliče `captureFormFor`/`todayFor` (mehanizem) in `packTexts` (`src/server/packs/i18n/index.ts`, ogrodje W0 vrne null, W2 dopolni kataloge).
- W3 pošilja pošto s transportom ogrodja in bere odstopanja, pomanjkljivosti, zapadlosti ter datoteke neposredno s Kysely; ne uvaža datotek poti W5.
- W6 bere pomanjkljivosti, dogodke in alarme senzorjev prek `entriesInRange` in navadnih poizvedb, ne prek poti W5.
- W4 ustvarja lokacije in območja; W1, W5 in W6 jih samo berejo prek mehanizma in svojih poizvedb.
- Sinhronizacijska pot W2 kliče `recordEntry` z `fromSync`; spletna pot W1 brez njega.

Ločenost: vsaka pripadajoča pot je ločena datoteka ali mapa, ki ne vsebuje datoteke drugega področja (`routes/haccp/` in `src/shared/haccp/` razdeljena po imenih datotek, `src/web/pages/haccp/` po podmapah, `src/web/i18n/` in `tests/haccp/` po datotekah, `e2e/` po številkah 51–57). W0 ustvari vsako datoteko iz tabele, zato nobeno področje ne ureja `app.ts`, `App.tsx`, `nav.ts` ali `SettingsLayout.tsx`. W0 preveri tabelo s skripto (nobena pot področja W1–W6 ni enaka poti drugega ali znotraj nje), kot pri nalogi 1.13 haccp-core.

Navigacija, ki jo doda W0: vnos vrstice »Sensoren« (`/sensoren`, modul `plan`, skupina `main`, za Načrtom); podnavigacija nastavitev »Benachrichtigungen« (vsak račun, ki ni postaja) in »Stationen« (`settings` branje); Standorte in Bereiche sta zavihka v Načrtu; Vorfälle in Mängel sta pogleda v Odstopanjih (`?ansicht=vorfaelle|maengel`). `navCount('/abweichungen')` = odprta odstopanja + zamujene pomanjkljivosti; `navCount('/sensoren')` = odprti alarmi senzorjev.

## 9. Tveganja in odprta vprašanja

Tveganja
- **Verodostojnost brez povezave.** Naprava z napačno uro bi lahko vnose prikazala kot zgodnejše. Ukrepi: odstopanje se izmeri ob vsaki sinhronizaciji in shrani v zgoščeni vrednosti; pravilo prihodnjega časa uporablja popravljeni čas; pravilo poznega vnosa ostane; PDF kaže oznake.
- **Prevodi avtorjev, ki niso materni govorci**, lahko zmedejo osebje. Ukrepi: nemščina vedno en dotik stran, kratka besedila, pregled pred izdajo (vprašanje 2).
- **Dostava e-pošte**: sprejem SMTP ne pomeni dostave. Ukrepi: izhodna vrsta s stanjem, testna pošta, števci aplikacije ostanejo vir resnice; potisna obvestila pozneje.
- **Poplava senzorskih podatkov**: prehod, ki pošilja vsako minuto za 20 naprav, ustvari 30.000 meritev na dan; en vstavek na meritev v eni paketni zahtevi pri tej velikosti zadostuje; čiščenje meritev po poteku hrambe predloge je poznejša sprememba.
- **Obremenitev področij**: W1 in W3 sta največji. Če W1 zamuja, se stran obhoda (naloga 2.5) najprej prenese na W7.
- **Migracija lokacij** spremeni enolični ključ imen naprav; dve enaki imeni v eni organizaciji prej nista bili mogoči, zato migracija na obstoječih podatkih ne more odpovedati.

Odprta vprašanja za lastnika izdelka
1. Druga stopnja eskalacije gre samo vgrajeni vlogi lastnika. Naj bo mogoč imenovani namestnik?
2. Kdo pred izdajo pregleda besedila tr, pl, ro, uk, ar (materni govorci iz pilotske kuhinje)?
3. Privzeti čas dnevnega poročila je 21:00 po lokalnem času: ustreza večini kuhinj ali raje naslednje jutro ob 07:00?
4. Ali naj postaja sploh sme vnašati brez povezave pri predlogah s poljem podpisa (podpisi se ohranijo kot slike in pošljejo pozneje)? Privzeto v tej zasnovi: da.
5. Meritve senzorjev: hraniti za vedno (kot zdaj) ali očistiti po poteku hrambe predloge?
6. Je mesečni »Betriebsbegehung« prava privzeta vrednost za vsak paket vrste obrata?
