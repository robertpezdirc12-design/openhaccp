## Why

Gostovana izdaja OpenHACCP (prijava, obračunavanje, kvote in stanje samo za branje po preizkusu) je v razcepu. Brez razširitvenih točk bi vsaka združitev z izvorom povzročila konflikte v `app.ts`, delavcu opravil, poteh in lupini. AGPL od uporabnika omrežne storitve zahteva tudi dostop do izvorne kode natančno izvajane različice; trenutno obstaja le povezava na repozitorij. Pristajalna stran lahko poleg tega prikaže samo, da naročanje še ni na voljo.

## What Changes

- **Register strežniških razširitev** (`src/server/extensions.ts`): `src/cloud/server/index.ts` razcepa, če obstaja, na enem mestu registrira vtičnike Fastify, vrste opravil, urna opravila, mape migracij, preverjanje konfiguracije in omejitve. Brez datoteke ni sprememb.
- **Omejitve** (`src/server/limits.ts`): privzeto prazni `assertCanAdd` pred ustvarjanjem lokacije, vira meritev ali naložene datoteke in en `writeGuard` pred vsako zapisovalno zahtevo API, ki jo registrirana razširitev lahko zavrne.
- **Spletna razširitvena mesta** (`src/web/extensions.ts`): poti, navigacija, pasice in besedila iz `src/cloud/web/index.ts` razcepa; v izvoru prazna.
- **`HOSTED_SIGNUP_URL`**: brez vrednosti je pristajalna stran nespremenjena; z vrednostjo se cena, FAQ in JSON-LD spremenijo v ponudbo s povezavo za 14-dnevni preizkus (`lang` in `src=landing`).
- **`GET /source` in `GIT_SHA`**: slika Docker vsebuje `git archive` zgrajenega commita in njegov SHA; `/source` ga ponudi brez prijave, noga pa poveže izvorno kodo te različice, kadar obstaja.

Ni novih dovoljenj modulov, revizijskih dogodkov ali osebnih podatkov; izvoz GDPR in anonimizacija se ne spremenita.

## Capabilities

### New Capabilities
- `extension-hooks`: strežniški register, omejitve in spletna razširitvena mesta za razcep.

### Modified Capabilities
- `landing-page`: ponudba z možnostjo naročila prek `HOSTED_SIGNUP_URL`.
- `platform`: arhiv izvorne kode izvajane različice na `/source`.

## Impact

`src/server/{app,index,migrate,config,landing}.ts`, delavec opravil in pot opravil, poti lokacij, senzorjev in nalaganja, `src/web/{App.tsx,lib/nav.ts,lang/index.ts,components/Shell.tsx,components/LegalFooter.tsx}`, HTML pristajalne strani, Dockerfile, `.dockerignore` (kontekst gradnje vključuje `.git`), tri datoteke Compose, `.env.example`, `docs/operations.md`. Brez novih odvisnosti.
