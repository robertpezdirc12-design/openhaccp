# Gradnja izdelka na osnovi

Razcepi repozitorij, zamenjaj identiteto in dodaj področje kot module. Posnemi zgradbo `tasks` (majhen modul) ali `persons` (s stransko ploščo, lastnimi polji in izvozom GDPR). Vsak sklop začni z `openspec new change <name>`.

## Zamenjava identitete

1. V `src/shared/brand.ts` nastavi `name`, `shortName`, `tagline`, `themeColor`, `themeColorDark`, `problemBase`, `sourceUrl` (lastni repozitorij; AGPL-3.0 zahteva ponudbo izvorne kode uporabnikom). Od tod berejo spletna lupina (`index.html` prek vtičnika Vite), PDF, e-pošta, izdajatelj TOTP in ime ključa.
2. V `src/web/public/logo.svg` in `favicon.svg` zamenjaj datoteki, imeni ohrani.
3. V `src/web/styles/tokens.css` nastavi barve (`light-dark(light, dark)`), pisave (uvozi `@fontsource` na vrhu), polmere in razmike. Komponente uporabljajo samo te žetone; drugod ne vpisuj fiksnih barv.
4. Nastavi `name` v `package.json`, `MAIL_FROM` v `.env.example` in `README.md`.

Besedila naj podpirajo jezike vmesnika in uporabnika tikajo. Ohrani tehnične predpone `ov_` (piškotek, sprožilniki); preimenovanje pokvari obstoječe namestitve brez koristi za uporabnike.

## Dodajanje področnega modula

Primer: modul `checks` (lastne kontrole HACCP). Imena so primeri.

1. **Migracija** — `migrations/0002_checks.sql`. Izdane migracije nikoli ne spreminjaj. Vsaka tabela vsebuje `organization_id uuid not null references organization(id)`, `created_at`, `updated_at` in sprožilnik `ov_bump_updated_at` (kopiraj iz tabele `task` v `0001_baseline.sql`). Pravno pomembni dnevi so stolpci `date`. Dodaj tip Kysely v `src/server/db.ts`.
2. **Dovoljenje** — dodaj `'checks'` v `MODULES` v `src/server/policy.ts` in oznako v `MODULE_LABEL` v `src/shared/access.ts`. V isti migraciji dodaj dostop vgrajenim vlogam z `create or replace function ov_seed_builtin_roles(org uuid)` z novim ključem, za obstoječe organizacije pa `alter table role disable trigger role_builtin_immutable; update role set permissions = permissions || '{"checks":"write"}' where builtin_key in ('admin','staff'); alter table role enable trigger role_builtin_immutable;`. Občutljiv modul dodaj v `MFA_MODULES`, da zapisi zahtevajo drugi faktor.
3. **Skupne sheme** — `src/shared/checks.ts`: sheme zod za vnos, popravek in DTO. Splet in strežnik uvažata isto datoteko.
4. **Strežniška pot** — `src/server/routes/checks.ts` izvozi `FastifyPluginAsyncZod`; registriraj jo v `src/server/app.ts` ob `taskRoutes`. V vsakem obdelovalniku uporabi `requireActor(req)`, `requirePermission(actor, 'checks', 'read' | 'write')` in poizvedbo z `where('organization_id', '=', actor.organizationId)`. Vsaka pot ima `schema: { tags, summary, body/params/querystring, response }` za OpenAPI. PATCH sprejme `If-Match` (`assertIfMatch`, `setETag` iz `src/server/http/`). Napake so `Problem` (RFC 9457). Pri denarnih ali podvojenim vnosom občutljivih zapisih dodaj pot v `IDEMPOTENT_ROUTES`.
5. **Revizijski dogodek** — v isti transakciji kot zapis: `await audit(tx, actor.organizationId, actor, { action: 'check.created', entityType: 'check', entityId, diff })`. Spletni kavlji sledijo dogodku, ko dodaš temo v `WEBHOOK_TOPICS` v `src/shared/webhooks.ts`.
6. **GDPR** — tabela, ki se sklicuje na `person`, mora biti vključena v izvoz po členu 15 (`ART15_TABLES` in izvoz v `src/server/routes/privacy.ts`) ter anonimizacijo (`src/server/gdpr/service.ts`). Tabela brez `organization_id` mora biti v `CHILDREN` v `src/server/exports/full.ts`. Do takrat testi ne uspejo.
7. **Spletna stran** — `src/web/pages/Checks.tsx` z `useTitle`, `PageHead`, tabelo in `Sheet` za posamezen zapis ter `InlineEdit` za posamezne vrednosti. API kliči z `api()` iz `src/web/lib/api.ts` in react-query. V `src/web/App.tsx` dodaj eno pot z neobveznim ID (`/kontrollen/:id?`), da odpiranje plošče ne ponovno ustvari seznama.
8. **Navigacija** — dodaj `{ label, path, icon, keywords, module: 'checks', group: 'main' }` v `nav` v `src/web/lib/nav.ts`. Skupino v `NAV_GROUPS` poimenuj po področju. Ukazna paleta uporablja isti seznam. Čakajoče delo sodi v `GET /overview/counts`, `navCount` in `waitingRows` (`src/web/lib/waiting.ts`).
9. **Test** — `tests/checks.test.ts` z `testApp()`, `reset()`, `setupOrganization()` in `userWithRole()` iz `tests/helpers.ts`: ustvari, preberi, preveri 403 za vlogo brez dostopa in revizijsko vrstico. `tests/attacks.test.ts` preverja vse poti z omejenimi vlogami; preveri uspeh.
10. **Specifikacija E2E** — `e2e/NN-checks.spec.ts` z `signIn(page)` iz `e2e/helpers.ts`. Stran dodaj seznamu v `e2e/20-a11y.spec.ts`, da jo preveri axe.
11. **Predstavitveni podatki** — razširi `src/server/demo/seed.ts`: podatke ustvari prek javnega API (`call('POST', '/checks', …)`), da uporablja enako preverjanje kot uporabniki.
12. **Specifikacija** — zahteva s scenariji v `openspec/changes/<name>/specs/<capability>/spec.md`; spremembo po združitvi arhiviraj. `npx @fission-ai/openspec validate --all --strict` mora uspeti.

## Odstranjevanje nepotrebnega

Namesto skrivanja izbriši pot, stran, navigacijo, teste, specifikacijo E2E in ključ modula ter dodaj migracijo, ki odstrani tabele. `MODULES.md` navaja, kaj je bilo odstranjeno iz OpenVerein in kje to najdeš.

## Preverjanje pred izdajo

```sh
npm run typecheck && npm run lint && npm test     # Samo en testni paket hkrati.
npm run test:e2e
npm run build && docker build -t <product> .
npx @fission-ai/openspec validate --all --strict
```
