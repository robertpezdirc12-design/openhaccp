## Context

OpenHACCP deluje kot javna predstavitev (`DEMO_MODE=true`, organizacija »Demo-Imbiss«, dva javna računa na prijavi, ponastavitev vsakih 24 ur). `haccp-core` in `haccp-wave-2` sta zgrajena. Sprememba doda, kar potrebuje vsaka aplikacija zbirke SaaS Killer: pristajalno stran pred aplikacijo, nemščino in angleščino v eni namestitvi ter oddaljeni strežnik MCP za pomočnike in vtičnik Claude. Izvedba poteka v temeljnem področju F0, nato v petih vzporednih področjih L1 do L5, sledi integrator ter pomočnika za vtičnik in ogrodje. Tabela področij (§9) določa, kdo sme urejati katero datoteko; skupne datoteke ustvari F0.

Viri: OpenVerein (`src/server/agents/`, `src/server/routes/agents.ts`, `src/shared/agents.ts`, `src/web/pages/settings/Agents.tsx`, `src/web/components/ConnectAgent.tsx`, `plugins/openverein/`, `.claude-plugin/marketplace.json`) za strežnik MCP in vtičnik; `research/openhaccp/targets.json` za cene konkurentov; `research/openhaccp/dossier.json` za pravna dejstva.

## Decisions

### D13 Naslovi URL
Vsaka aplikacija zbirke ima svojo poddomeno. `https://haccp.saas-killer.de/` je pristajalna stran; aplikacija (prijava in vse strani) je pod `/app` (`/app/anmelden`, `/app/`, `/app/protokoll`, `/app/pruefung/<token>`, …). API ostane na `/api/v1`, dokumentacija API na `/api/docs`, končna točka MCP na `/mcp`. Stare korenske poti (`/anmelden`, `/protokoll`) se ne preusmerijo: odgovorijo s 404.

### D14 Pristajalna stran
Statični HTML po jeziku, ki ga strežnik na `/` izriše brez enostranske aplikacije, z lastnim CSS na oblikovnih žetonih. Iskalniki ga smejo indeksirati samo pri `ALLOW_INDEXING=true`; `/app` in API vedno odgovorita z noindex.

### D15 Jeziki
Jezika vmesnika sta `de` in `en`. Ena namestitev ponuja oba. Gostitelji v `EN_HOSTS` (v produkciji `haccp.saas-killer.com`) privzeto uporabljajo angleščino, vsi drugi nemščino. Obiskovalec in prijavljeni uporabnik lahko preklopita; izbira se ohrani. Sedem jezikov vnosnih zaslonov ostane. Angleška različica ohrani pravno podlago EU in Nemčije (Uredba (ES) št. 852/2004, LMHV, IfSG, … z njihovimi imeni): je prevod, ne prilagoditev britanskemu ali ameriškemu pravu. Predstavitveni podatki ostanejo kot vneseni.

### D16 MCP
Oddaljeni strežnik MCP po zgledu OpenVerein: končna točka `/mcp`, OAuth za interaktivne odjemalce in osebni žetoni, seznam orodij iz metapodatkov poti (OpenAPI), vsak klic s pravicami uporabnika, ki je povezal pomočnika, stran z nastavitvami »Pomočniki« s povezavami, klici in preklicem. To bo dobila vsaka prihodnja aplikacija, zato koda ostane produktno nevtralna.

### D17 Vtičnik
Vtičnik Claude za OpenHACCP v javnem repozitoriju pod `plugins/openhaccp/` z `.claude-plugin/marketplace.json` v korenu, po zgledu vtičnika OpenVerein.

### D18 Gostovana ponudba
Pristajalna stran ponuja gostovano različico po običajnih cenah SaaS. Nakup še ni mogoč: stran pokaže načrtovane cene in sprejme zanimanje samo prek kontaktne povezave (`%CONTACT_URL%`, §2). Brez plačila in brez obrazca, ki shranjuje podatke.

### D19 Ogrodje
Vse, kar ni specifično za HACCP (osnovna pot, mesto pristajalne strani, jezikovni okvir, strežnik MCP, prijava v predstavitev), ostane brez izrazov in uvozov HACCP, tako da lahko poznejši pomočnik to nespremenjeno kopira v skupno ogrodje (`SaaSKiller/chassis`, zunaj tega repozitorija). Produktno specifična vsebina (pristajalni HTML, besedila katalogov, znamka) je v datotekah, ki jih §9 določa kot produktne.

### Najpreprostejše izbire, kjer zahteva molči (F0)
- Jezik zahteve določa samo piškotek `ui_lang`; `Accept-Language` se prezre, zato nemška domena za angleški brskalnik ostane nemška, razen če obiskovalec preklopi.
- Skupni predstavitveni računi nikoli ne shranijo nastavitve (samo piškotek), sicer bi en obiskovalec spremenil jezik naslednjemu.
- Pri `MULTI_TENANT=true` vsak gostitelj organizacije na `/` pokaže isto pristajalno stran.
- Sveža namestitev brez organizacije: `/` preusmeri na `/app/` (nastavitev).

## 1. Shema URL in strežena vsebina

| Pot | Streže | Opombe |
|---|---|---|
| `/` | `src/server/landing.ts` | `de.html` ali `en.html` iz `src/landing/`; `/?lang=de|en` preklopi in nastavi piškotek; sveža namestitev → 302 `/app/` |
| `/landing/*` | `src/server/landing.ts` (statično) | slike itd. iz `src/landing/`; datoteke `.html` niso postrežene kot datoteke |
| `/app`, `/app/`, `/app/*` (brez končnice) | `app.ts` | lupina SPA (`dist/web/index.html`, vedno `noindex`) |
| `/app/assets/*`, `/app/sw.js`, `/app/logo.svg`, `/app/favicon.svg` | `@fastify/static` na `dist/web`, predpona `/app/` | Vite `base: '/app/'` |
| `/app/assets/landing.css` | gradnja Vite iz `src/landing/landing.css` | stalno ime, uvozi `src/web/styles/tokens.css` in pisave |
| `/app/manifest.webmanifest` | `routes/manifest.ts` | `id`, `start_url`, `scope` = `/app/` |
| `/api/v1/*`, `/api/docs` | nespremenjeno | |
| `/mcp`, `/oauth/register`, `/oauth/authorize`, `/oauth/token`, `/.well-known/oauth-protected-resource[/mcp]`, `/.well-known/oauth-authorization-server` | `src/server/agents/` (L2) | rezervira F0, 501 do L2 |
| vse drugo | dokument o težavi 404 | vključno s starimi korenskimi potmi |

- Usmerjevalnik: `BrowserRouter basename="/app"`; poti `Link`/`navigate` v aplikaciji ostanejo kot prej (`/protokoll`). Surovi `href` in povezave zunaj usmerjevalnika uporabljajo `appPath()` iz `src/shared/appBase.ts`.
- Storitveni delavec: `/app/sw.js`, obseg `/app/`, predpomnilnika `ohaccp-shell-v2` / `ohaccp-assets-v2`, ključ lupine `/app/`; prezre vse zunaj `/app/` in `/app/pruefung/`. Stari delavec na `/sw.js` ob naslednjem preverjanju posodobitve dobi 404 in ga brskalnik odstrani.
- Povezave v e-pošti in odgovorih API: `appUrlOf(org)` / `appUrlFor(db, orgId)` v `src/server/tenant.ts` (= `baseUrlOf` + `/app`). `PUBLIC_URL` ostane goli izvor. Povezave `/api/...` (List-Unsubscribe, povratni klic OIDC) ohranijo `baseUrlOf`.
- OIDC se vrne na `/app/anmelden…`; dodatno preverjanje brez `zurueck` se vrne na `/app/`.
- Piškotki ohranijo `path: '/'` (seja, izziv WebAuthn, `ui_lang`); piškotek poteka OIDC ohrani `/api/v1/auth/oidc`.
- Roboti: `onSend` vsakemu odgovoru doda `X-Robots-Tag: noindex, nofollow`, razen `/` in `/landing/*` ob `ALLOW_INDEXING=true`. `index.html` vedno ohrani meta oznako za robote.

## 2. Mesto pristajalne strani (pogodba F0 ↔ L1)

- L1 upravlja `src/landing/`: `de.html`, `en.html` (celotna dokumenta, `<html lang="de|en">`), `landing.css` in slike pod `src/landing/img/` (postrežene kot `/landing/img/…`).
- `landing.css` se začne z `@import '../web/styles/tokens.css';` in uporablja samo žetone. HTML ga poveže kot `/app/assets/landing.css`, ikono kot `/app/favicon.svg`, logotip pa kot `/app/logo.svg`.
- Strežnik v HTML zamenja `%CONTACT_URL%` (spremenljivka `CONTACT_URL`, privzeto stran težav repozitorija); drugega predloganja ni. JavaScript ni potreben; če ga L1 doda, je vdelan in majhen.
- Jezikovni povezavi: `/?lang=en` in `/?lang=de` (nastavita isti piškotek kot preklop v aplikaciji). »Demo öffnen« / »Open the demo« vodi na `/app/anmelden`.
- `tests/lang.test.ts` (F0) preverja `<html lang>` in povezavo na `/app/anmelden` v obeh datotekah; L1 ohrani oboje.

## 3. Določitev jezika

Vrstni red: (1) `app_user.ui_language` prijavljenega uporabnika (null = brez izbire), (2) piškotek `ui_lang`, (3) privzeta nastavitev gostitelja (`EN_HOSTS` → `en`, sicer `de`).

- Migracija `0014_ui_language.sql` (F0): `app_user.ui_language text check in ('de','en')`.
- `GET /api/v1/config` doda `language` (piškotek, sicer gostitelj) in `languages: ['de','en']`.
- `GET /api/v1/auth/me` (`Me`) doda `uiLanguage: 'de' | 'en' | null`.
- `PUT /api/v1/language` `{ language }` (javno): nastavi piškotek (1 leto, pot `/`) in za prijavljenega uporabnika zunaj predstavitvenega načina ter predstavitvene organizacije shrani izbiro. Odgovori z `{ language }`.
- Strežnik: `req.uiLang` se nastavi v zgodnjem kavlju `onRequest` iz piškotka/gostitelja, po določitvi akterja pa iz `actor.uiLanguage`. `Actor.uiLanguage` se izpolni v `auth/session.ts`.

## 4. Vmesniki katalogov

### Splet (`src/web/lang/`, F0, ogrodje)
- `index.ts`: `UiLangProvider` (v `App.tsx`, začetno = `me.uiLanguage ?? config.language`), `useUiLang()` → `{ lang, setLang }`, `useText()` → `tx(key, vars)`, `text(lang, key, vars)` za kodo zunaj React, tipa `TextKey`, `Tx`. Angleščina po ključih uporabi nemščino kot nadomestilo; nadomestna polja `{name}`.
- Datoteke katalogov, ena na področje, vsaka `export const <name> = { de, en }` z `const de = { … } as const` in `const en: Record<keyof typeof de, string>` (prevajalnik zavrne manjkajoči angleški ključ):
  - `catalog/core.ts` F0 (preklop, dokazna besedila; po F0 zamrznjeno)
  - `catalog/shell.ts` L3, `catalog/product.ts` L4 (produktni katalog; za OpenHACCP strani HACCP in zbirka komponent), `catalog/agents.ts` L2
- Predpone ključev ločujejo datoteke: L3 `shell.*`, `auth.*` (razen `auth.signIn.title`, F0), `setup.*`, `overview.*`, `persons.*`, `documents.*`, `tasks.*`, `comm.*`, `settings.*`, `nav.*`; L4 `haccp.*` in `kit.*`; L2 `agents.*`; F0 `lang.*` ter trije dokazni ključi.
- `LangSwitch` (`src/web/components/LangSwitch.tsx`, F0): v nogi stranske vrstice, mobilnem meniju »Mehr« in `AuthLayout` (prijava, nastavitev, povabilo, ponastavitev gesla).
- Vnosni zasloni ohranijo `src/web/i18n` (`useT`, `CaptureScope`, sedem jezikov). L4 določi, kako privzeti jezik vnosa sledi jeziku vmesnika za osebne račune (`baseLang`), brez spremembe profilov postaj.
- `document.documentElement.lang` sledi jeziku vmesnika.

### Strežnik (`src/server/lang/`, F0, ogrodje)
- `index.ts`: `hostLang(host)`, `requestLang(req)`, `resolveLang(req, preference)`, `msg(lang, key, vars)`, `msgIf(lang, key)`, tip `MsgKey`.
- Datoteke katalogov: `catalog/core.ts` F0, `catalog/server.ts` L5, `catalog/agents.ts` L2, enake oblike kot na spletu.
- Težave: `sendProblem` (`http/problem.ts`) uporabi `problem.<code>.title` / `problem.<code>.detail` iz katalogov, ko je `req.uiLang` enak `en`, in pošlje `Content-Language`. Koda s spremenljivim nemškim naslovom (npr. `not-found` prek `notFound(what)`) potrebuje različne ključe ali kode: odloči L5. Dokazni ključ: `problem.unauthorized.title`.
- E-pošta, PDF in izvozi izberejo jezik prejemnika ali vlagatelja zahteve: `resolveLang(req, actor.uiLanguage)` za zahteve, `app_user.ui_language ?? 'de'` za e-pošto iz opravil (L5 lahko doda privzeti jezik gostitelja organizacije).

## 5. Vmesnik MCP (pogodba F0 ↔ L2, preneseno iz OpenVerein)

- `src/server/agents/index.ts` izvozi natanko dve funkciji, ki ju pokliče `app.ts`: `registerAgentHooks(app, db)` pred kavljem akterja (razreševanje osebnega žetona, `req.agentToken`, omejitev hitrosti, dnevnik klicev) in `registerAgentEndpoints(app, db)` po API (končne točke MCP in OAuth). `src/server/routes/agents.ts` izvozi `agentRoutes`, registriran pod `/api/v1`.
- Končne točke (kot OpenVerein): `POST /mcp` (Streamable HTTP brez stanja, odgovori JSON, eno sporočilo na zahtevo, 64 kB), `GET`/`DELETE /mcp` → 405; ob 401 `WWW-Authenticate: Bearer resource_metadata="<base>/.well-known/oauth-protected-resource/mcp"`. OAuth 2.1: `/.well-known/oauth-protected-resource[/mcp]`, `/.well-known/oauth-authorization-server`, `POST /oauth/register` (dinamična registracija javnih odjemalcev, PKCE S256), `GET /oauth/authorize` → preusmeritev na stran soglasja `/app/verbinden?…`, `POST /oauth/token` (kodirano kot obrazec, samo `authorization_code`).
- API (`/api/v1`, oznaka `agents`): `GET /personal-tokens`, `POST /personal-tokens` (dodatno preverjanje), `POST /personal-tokens/:id/revoke`, `GET /oauth/request`, `POST /oauth/consent`; dnevnik klicev na seznamu žetonov.
- Orodja: eno orodje na operacijo OpenAPI (ime = operationId), izključitve kot v OpenVerein (prijava, upravljanje žetonov, operater, nalaganje surovih datotek, javne poti); nad 60 vidnimi operacijami tri metaorodja (iskanje, opis, klic). Vsak klic poteka kot zahteva iste poti v procesu z žetonom klicatelja, zato pravice, validacija, idempotentnost, revizija in omejitve ostanejo nespremenjene. Dodatni metapodatki po poti so v lastni mapi L2 s ključem operationId; L2 ne ureja datotek poti.
- Žetoni: predponi `ov_pat_` (osebni) in `ov_oat_` (odobritev OAuth, velja samo na `/mcp`); ključi API ohranijo `ov_`. Največ 10 aktivnih na uporabnika; shrani se samo zgoščena vrednost; pravica branja ali pisanja; neobvezna omejitev modulov; potek.
- Predstavitveni način: L2 določi, kaj javna predstavitev dovoljuje (vsaj seznam orodij z žetonom, ustvarjenim v predstavitvi); ustvarjanje žetonov ne sme omogočiti, da en obiskovalec zaklene drugega.
- Splet: stran nastavitev `/app/einstellungen/agenten` (`src/web/pages/settings/Agents.tsx`, nadomestno mesto F0; vnos v podnavigaciji nastavitev, skrit za račune postaj) in stran soglasja `/app/verbinden` (`src/web/pages/agents/Connect.tsx`, pot F0 registrira za prijavljene in neprijavljene obiskovalce).
- Odvisnost `@modelcontextprotocol/sdk` 1.32.1 doda F0 (ista različica kot OpenVerein).
- Produktno nevtralno: imena, navodila in URI-ji virov prihajajo iz `BRAND` (brez dobesednega »OpenHACCP« v `src/server/agents/`).

## 6. Številke migracij

| Številka | Odgovorni | Vsebina |
|---|---|---|
| 0014 | F0 | `app_user.ui_language` (izdano) |
| 0015 | L2 | `personal_token`, `agent_call` |
| 0016 | L2 | `oauth_code` |
| 0017 | L5 | rezervirano (npr. jezik prejemnikov samo e-pošte) |
| 0018 | integrator | rezervirano |

## 7. Okoljske spremenljivke

| Spremenljivka | Privzeto | Pomen |
|---|---|---|
| `EN_HOSTS` | prazno | z vejico ločen seznam gostiteljev s privzeto angleščino (v produkciji `haccp.saas-killer.com`) |
| `CONTACT_URL` | `<sourceUrl>/issues` | kontaktna povezava gostovane ponudbe na pristajalni strani |
| `ALLOW_INDEXING` | `false` | indeksirati je mogoče samo pristajalno stran |
| `PUBLIC_URL` | `http://localhost:$PORT` | goli izvor; povezave aplikacije dodajo `/app` |
| `LANDING_DIR` | `src/landing` | mesto pristajalnega HTML (testi, drugi izdelki) |

`EN_HOSTS` in `CONTACT_URL` se posredujeta v `docker-compose.yml`, `deploy/compose.yml` in `compose.coolify.yml`; Dockerfile kopira `src/landing`.

## 8. Cene gostovane ponudbe (vhod za L1)

Konkurenti z dokumentacijo HACCP redko objavljajo cene (`targets.json`): nekateri ponudbo podajo šele po prodajnem klicu (flowtify, testo Saveris Food), drugi objavijo mesečne pakete po lokaciji. L1 izpelje načrtovano cenovno logiko iz objavljenih cen v `targets.json`, jih z datumom označi kot »načrtovane«, ne navaja cen konkurentov, ki jih ni v datoteki, ne izmišljuje si popustov ali števila strank in zanimanje poveže na `%CONTACT_URL%`. Cene na lokacijo in mesec brez pristojbin na uporabnika ustrezajo izdelku (število zaposlenih se spreminja, postaje so skupne).

## 9. Tabela področij (izključne datoteke)

Seznami so ločeni. Področje, ki potrebuje spremembo drugje, jo zapiše v `HANDOFF-<lane>.md` v korenu repozitorija; integrator jo uporabi. »Zamrznjene« datoteke je ustvaril F0 in jih spreminja samo integrator.

| Področje | Izključne datoteke in mape |
|---|---|
| **F0** temelji (najprej, nato zamrznjeno) | `src/shared/appBase.ts`, `src/shared/lang.ts`, `src/server/landing.ts`, `src/server/lang/index.ts`, `src/server/lang/catalog/core.ts`, `src/server/routes/language.ts`, `src/web/lang/index.ts`, `src/web/lang/catalog/core.ts`, `src/web/components/LangSwitch.tsx`, `migrations/0014_ui_language.sql`, `tests/lang.test.ts`, `tests/robots.test.ts`, `e2e/61-landing-lang.spec.ts`, `HANDOFF-F0.md` |
| **L1** pristajalna stran | `src/landing/**`, `tests/landing.test.ts`, `e2e/80-landing.spec.ts`, `ops/shots/suite/L1/`, `HANDOFF-L1.md` |
| **L2** strežnik MCP | `src/server/agents/**`, `src/server/routes/agents.ts`, `src/shared/agents.ts` (novo), `src/server/lang/catalog/agents.ts`, `src/server/auth/session.ts`, `src/server/policy.ts`, `src/web/pages/settings/Agents.tsx`, `src/web/pages/agents/**`, `src/web/lang/catalog/agents.ts`, `migrations/0015_*.sql`, `migrations/0016_*.sql`, `tests/agents/**`, `e2e/81-agents.spec.ts`, `docs/agents.md` (novo), `ops/shots/suite/L2/`, `HANDOFF-L2.md` |
| **L3** angleščina: lupina in strani platforme | `src/web/components/**` razen `kit/**` and `LangSwitch.tsx`; `src/web/pages/*.tsx` (vrhnja raven: Login, Setup, Overview, Persons, Documents, Tasks, Communication, AcceptInvite, ResetPassword, Unsubscribe, Design); `src/web/pages/settings/**` razen `Agents.tsx`; `src/web/lib/**`; `src/web/styles/app.css`; `src/shared/access.ts`; `src/web/lang/catalog/shell.ts`; `tests/english-shell.test.ts`; `e2e/62-english-shell.spec.ts`; `ops/shots/suite/L3/`; `HANDOFF-L3.md` |
| **L4** angleščina: strani HACCP in zbirka komponent | `src/web/pages/haccp/**`, `src/web/components/kit/**`, `src/web/i18n/**`, `src/web/offline/**`, `src/shared/haccp/labels.ts`, `src/shared/haccp/format.ts`, `src/web/lang/catalog/product.ts`, `tests/english-haccp.test.ts`, `e2e/63-english-haccp.spec.ts`, `ops/shots/suite/L4/`, `HANDOFF-L4.md` |
| **L5** angleščina: strežniška besedila | `src/server/**` razen datoteke F0, L2 in integratorja; `src/shared/**` razen datoteke F0, L2, L3, L4 in `src/shared/brand.ts`; `src/server/lang/catalog/server.ts`; `migrations/0017_*.sql`; `tests/english-server.test.ts`; `ops/shots/suite/L5/`; `HANDOFF-L5.md` |
| **Integrator** | `src/server/app.ts`, `src/server/index.ts`, `src/server/config.ts`, `src/web/App.tsx`, `src/web/main.tsx`, `src/web/index.html`, `src/web/public/**`, `src/shared/brand.ts`, `src/web/styles/tokens.css`, `package.json`, `package-lock.json`, `vite.config.ts`, `playwright.config.ts`, `vitest.config.ts`, `eslint.config.js`, `tsconfig.json`, `Dockerfile`, `docker-compose.yml`, `deploy/**`, `compose.coolify.yml`, `.env.example`, `e2e/helpers.ts`, `tests/helpers.ts`, vsi drugi obstoječi testi in specifikacije e2e, `migrations/0018_*.sql`, `README.md`, `PRODUCT.md`, `DESIGN.md`, `AGENTS.md`, `MODULES.md`, `docs/**` razen `docs/agents.md`, `openspec/**` (vključno z `tasks.md`), vsi `HANDOFF-*.md` (bere jih) |
| **Pomočnik za vtičnik** | `plugins/openhaccp/**`, `.claude-plugin/marketplace.json` |
| **Pomočnik za ogrodje** | `SaaSKiller/chassis/**` (zunaj tega repozitorija); bere produktno nevtralne datoteke iz D19 |

Datoteke brez lastniškega področja (paketi, predstavitveni podatki, obstoječe migracije) v tej spremembi ostanejo nespremenjene.

## 10. Tveganja

- Nameščene PWA ohranijo stari id manifesta `/` in začetni URL `/`; po premiku odprejo pristajalno stran. Uporabniki jih ponovno namestijo iz `/app/`. Sprejeto (doslej samo predstavitev).
- Zaznamki starih korenskih poti prenehajo delovati (D13: brez preusmeritev).
- Angleška in nemška besedila lahko odstopijo: tip kataloga zavrne manjkajoči angleški ključ, ne pa zastarelega.
