# Odstranjeni moduli

Osnova izhaja iz OpenVerein pri commitu `a90c228` (https://github.com/KI-Klub-Werder-e-V/openverein). Moduli so bili odstranjeni, ker sodijo v področje društev ali distribucijske kanale, ki jih osnova ne vključuje. Za vrnitev modula ga kopiraj iz navedenega commita. Poti so poti OpenVerein. »Testi« pomeni `tests/<name>*.test.ts`, »e2e« pa `e2e/*<name>*.spec.ts`.

Vsak odstranjeni modul je imel tudi tabele v `migrations/` (106 datotek, nadomeščenih z osnovno `migrations/0001_baseline.sql`), tipe v `src/server/db.ts`, vnose v `src/server/policy.ts` in zahteve v `openspec/specs/`.

| Modul | Strežnik | Splet | Skupno, testi, specifikacije |
|---|---|---|---|
| Člani, številke, status, prenehanje, potrdila, voščila, prehodi po starosti | `src/server/routes/members.ts`, `src/server/members/*` | `pages/Members.tsx`, `components/Member*.tsx` | `shared/members.ts`; testi `members*`; specifikacija `members` |
| Gospodinjstva, plačniki | `routes/households.ts`, `routes/payers.ts` | `pages/Households.tsx` | `shared/households.ts`, `shared/payers.ts` |
| Skupine in oddelki | `routes/groups.ts` | `pages/Groups.tsx` | `shared/groups.ts`; specifikacija `groups-and-roles` (del skupin) |
| Stiki članov, zahteve za spremembe | `routes/contacts.ts`, `routes/changes.ts` | zavihki plošče člana | tests `contacts*`, `changes*` |
| Članarine in obračuni | `routes/fees.ts`, `src/server/fees/*`, `src/server/imports/fees.ts` | `pages/Fees.tsx`, `pages/FeeRuns.tsx` | `shared/fees.ts`; specifikaciji `fees`, `fees-and-invoices` |
| Direktna bremenitev SEPA | `routes/sepa.ts`, `src/server/sepa/*` | in `pages/Fees.tsx`, `pages/Invoices.tsx` | `shared/sepa.ts`, `shared/iban.ts`; specifikacija `sepa` |
| Bančništvo, usklajevanje | `routes/banking.ts`, `src/server/banking/*` | `pages/Bank.tsx`, `pages/BankReconciliation.tsx` | spec `banking` |
| Glavna knjiga, uvozi, proračun, poročila | `routes/ledger.ts`, `routes/ledgerImports.ts`, `routes/budget.ts`, `routes/reports.ts`, `src/server/ledger/*` | `pages/Ledger.tsx`, `pages/LedgerImport.tsx`, `pages/Budget.tsx` | `shared/ledger.ts`; specifikacija `bookkeeping` |
| Računi (XRechnung), ponudbe, artikli | `routes/invoices.ts`, `routes/offers.ts`, `routes/articles.ts`, `src/server/invoices/*` | `pages/Invoices.tsx` | `shared/invoices.ts`, `shared/offers.ts`; `scripts/validate-xrechnung.sh`, `scripts/xrechnung-samples.ts`; specifikacija `invoicing` |
| Dokazila | `routes/receipts.ts`, `src/server/receipts/*` | `pages/Receipts.tsx` | `shared/receipts.ts` |
| Donacije, potrdila o donacijah | `routes/donations.ts`, `src/server/donations/*` | `pages/Donations.tsx` | `shared/donations.ts` |
| Pavšali za vodje vadbe in prostovoljce, stroški | `routes/allowances.ts` | `pages/Allowances.tsx` | `shared/allowances.ts`, `shared/expenses.ts` |
| Dogodki, koledar, uvoz ICS/CSV | `routes/events.ts`, `src/server/events/*` | `pages/Events.tsx`, `pages/CalendarWidget.tsx` | `shared/events.ts`, `shared/recurrence.ts`; specifikacija `events` |
| Skupščine in seje uprave | `routes/assemblies.ts` | `pages/Assemblies.tsx` | `shared/assemblies.ts` |
| Ankete | `routes/polls.ts` | `pages/Ankete.tsx` | — |
| Prijave za članstvo | `routes/applications.ts`, `src/server/applications/*` | `pages/Applications.tsx`, `pages/ApplicationForm.tsx`, `settings/ApplicationSettings.tsx` | `shared/applications.ts` |
| Portal članov | `routes/portal.ts` | `src/web/portal/*` | specs `member-portal`, `portal` |
| Profili (javni profili, uvoz KI-Klub) | `routes/profiles.ts`, `src/server/profiles/*` | `pages/Profiles.tsx`, `settings/ProfileTypes.tsx` | `shared/profiles.ts` |
| PayPal | `routes/paypal.ts`, `src/server/payments/*` | `settings/PaypalSettings.tsx` | — |
| Potrdila o nekaznovanosti | `routes/policeChecks.ts`, `src/server/members/policeChecks.ts` | `pages/PoliceChecks.tsx` | `shared/policeChecks.ts` |
| Priznanja | in `routes/reports.ts`, `routes/privacy.ts` | `pages/Honours.tsx` | `shared/honours.ts` |
| Popis članstva | in `routes/reports.ts` | `pages/Census.tsx` | — |
| Delovne ure | `routes/workHours.ts` | `pages/WorkHours.tsx` | — |
| Inventar in izposoja | `routes/inventory.ts` | `pages/Inventory.tsx` | — |
| Uvozi (CSV/XLSX, Campai) | `routes/imports.ts`, `src/server/imports/*` | `settings/ImportSettings.tsx` | `shared/import.ts`; specifikacija `import` |
| Dvojniki | `routes/duplicates.ts` | `pages/Dvojniki.tsx` | `shared/words.ts` |
| Izvozi članov (seznami, vCards) | `routes/exports.ts` | dejanja seznama | — |
| Strežnik MCP, pomočniki, njihovi žetoni, OAuth za MCP | `routes/agents.ts`, `src/server/agents/*` | `settings/Agents.tsx` | `shared/agents.ts`; `plugins/`, `glama.json`, `server.json`, `.claude-plugin/` |
| Domorodne aplikacije | — | `android/`, `ios/`, `capacitor.config.ts`, `codemagic.yaml` | `docs/mobile.md` |
| CLI za lastno gostovanje | `ovctl`, `scripts/ovctl-*.sh` | — | spec `platform` (deli ovctl) |
| Priročniki in postopki | — | — | `docs/anleitung/`, `docs/handbuch-*.md`, `docs/verfahrensdokumentation.md`, `docs/avv-vorlage.md`, `docs/export-schema.md`, `docs/test-debt.md`, `docs/media/` |
| Dokumentacija oblikovanja in skripta QA | — | — | `DESIGN.md`, `PRODUCT.md`, `.impeccable/`, `scripts/design-qa.ts` |
| Logotip in barve društva | nalaganje logotipa v `routes/organization.ts` | `settings/ClubSettings.tsx` (del za identiteto izdelka) | identiteta izdelka je zdaj v `src/shared/brand.ts` and `tokens.css` |


Preimenovano namesto odstranjeno: člani → `persons` (generična oseba, na katero se nanašajo podatki, `src/server/routes/persons.ts`), `ClubSettings.tsx` → `settings/OrganizationSettings.tsx`, specifikacija `groups-and-roles` → `roles-and-audit`, `club-operations` → `tasks`.

OpenHACCP ohranja te strani in poti osnove, vendar jih odstrani iz navigacije: Pregled (`/uebersicht`, začetna stran je Danes), Komunikacija, Opravila in Osebe (pogled zaposlenih je Ekipa).
