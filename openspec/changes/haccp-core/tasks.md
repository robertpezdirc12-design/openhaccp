Področja sledijo design.md §6. L0 poteka samostojno in pusti nabor testov uspešen; L1–L7 potekajo vzporedno, vsako v svojem delovnem drevesu git, in urejajo samo svoje datoteke; L8 poteka samostojno na koncu. Vsako področje pred predajo izvede `npm run typecheck && npm run lint && npm test` (vitest, največ 4 delavci) in svoje teste e2e, po en nabor naenkrat. Če potrebuje spremembo zunaj svojih datotek, jo zapiše v `HANDOFF-<lane>.md` v korenu delovnega drevesa za L8 (brez commita v main).

## 1. L0 Temelji (samostojno, najprej)

- [x] 1.1 Migracije `0002_haccp_access.sql` … `0007_haccp_export.sql` natančno po design.md §1, vključno z novim `ov_seed_builtin_roles`, preimenovanji vlog in novimi vlogami za obstoječe organizacije, vrstico `haccp_settings` na organizacijo, sprožilniki samo za dodajanje in varovanje koncepta; tipi Kysely za vsako novo tabelo in stolpec v `src/server/db.ts`
- [x] 1.2 `src/server/policy.ts`: moduli `checks`, `plan`, `deviations`, `staff`, `allergens`, `suppliers`, `haccp`; `src/shared/access.ts`: `MODULE_LABEL` in `ACTION_LABEL` za vsak revizijski dogodek iz proposal.md; `src/shared/webhooks.ts`: temi `check`, `deviation`; `IDEMPOTENT_ROUTES` dobi `POST /checks/entries` in `POST /checks/entries/:id/corrections`
- [x] 1.3 Preimenuj vgrajene vloge v obstoječih testih in specifikacijah e2e (`Admin` → `Inhaber:in`, `Mitarbeit` → `Mitarbeiter:in`, `Lesezugriff` → `Prüfer:in`); `tests/attacks.test.ts` še vedno uspe z novimi potmi
- [x] 1.4 Skupne sheme: `src/shared/haccp/fields.ts` (polje, pravilo, `templateDefinition`, `entryValues`, `evaluation`), `schedule.ts`, `labels.ts` (kategorije, vrste naprav, vloge v kuhinji, 14 alergenov, stanja), `format.ts` (oblikovanje vrednosti za vmesnik in PDF); prva različica vsake datoteke področja `src/shared/haccp/{plan,checks,record,deviations,staff,suppliers,allergens,concept,exports,packs}.ts` z imeni shem iz design.md §2
- [x] 1.5 Mehanizem `src/server/haccp/`: `canonical.ts`, `chain.ts` (dodajanje in preverjanje), `evaluate.ts`, `limits.ts` (privzeti profili s podlago in URL), `due.ts` (`ensureDue`, `generateDueForAll`, `markMissed`, ponovno ustvarjanje ob spremembi), `pin.ts` (zgoščena vrednost, pravila, preverjanje z zaklepom), `performer.ts`, `entries.ts` (`recordEntry`), `query.ts` (`entriesInRange`); enotski testi ob vsaki datoteki (`*.test.ts`)
- [x] 1.6 `src/server/index.ts`: urni `generateDueForAll` + `markMissed`
- [x] 1.7 `src/server/pdf/table.ts`: izrisovalnik tabel A4 ležeče s pdfkit, blokom glave, ponovljeno glavo tabele, stranjo »x von y«, nogo in vodnim žigom DEMO, z uporabo `FONT`/`FONT_BOLD` iz `letter.ts`; test izriše 300 vrstic
- [x] 1.8 `src/server/packs/types.ts`, `install.ts` (`installPack`, idempotentno po ključu predloge), `index.ts` (register samo s testnim paketom), `test-pack.ts` (hlajenje po napravi, ohlajanje z `max_duration`, prejem blaga z izbiro dobavitelja, tedensko čiščenje)
- [x] 1.9 Datoteke poti `src/server/routes/haccp/{plan,checks,record,deviations,staff,suppliers,allergens,concept,exports,inspect,packs}.ts`, registrirane v `src/server/app.ts`; vsaka ima končne točke s shemo in preverjanjem pravic, z odgovorom 501 `not-implemented`, kjer področje še dopolni izvedbo, razen minimalnega delujočega nabora za temeljni test e2e: `POST /checks/entries`, `GET /checks/today`, `GET /record/chain/verify`
- [x] 1.10 GDPR: `ART15_TABLES`, `PERSON_EXPORT`, `PERSON_NOT_EXPORTED`, izvoz dokazil zaposlenih, vnosov in povezanega računa po členu 15 v `src/server/routes/privacy.ts`; spremembe `anonymise()` v `src/server/gdpr/service.ts` (povezave GDPR v design.md §1); dodatki `GET /overview/counts` in `/auth/me` v `src/server/routes/access.ts` in `src/shared/auth.ts`
- [x] 1.11 Splet: `src/web/lib/nav.ts` (vnosi, skupina »Betrieb«, oznaka `tab` za spodnjo vrstico, filter postaje, števci), `src/web/components/Shell.tsx` (vrstica zavihkov iz `tab`, preusmeritev postaje), `src/web/lib/waiting.ts`, `src/web/App.tsx` (poti `/`, `/protokoll/:id?`, `/abweichungen/:id?`, `/plan/*`, `/team/:id?`, `/lieferanten/:id?`, `/allergene/:id?`, `/haccp-konzept/*`, `/export`, `/einrichtung`, javna `/pruefung/:token`; pregled se premakne na `/uebersicht`); nadomestni `index.tsx` z `useTitle` + `PageHead` v vsaki mapi področja pod `src/web/pages/haccp/`; `e2e/20-a11y.spec.ts` našteva vse nove poti
- [x] 1.12 Testi: `tests/haccp/fixtures.ts` (organizacija s testnim paketom, naprave, osebje s PIN, uporabniki po vlogah, pripomoček `recordAt()`), `tests/haccp/engine.test.ts` (oba primera zasnove, prednost omejitev, pravilo poznega vnosa, dan spremembe poletnega časa), `tests/haccp/foundation.test.ts` (matrika vlog po poteh, sprožilec samo za dodajanje zavrne update/delete/truncate, preverjanje verige zazna spremembo ob izklopljenih sprožilnikih, anonimizacija ohrani verigo, pokritost člena 15)
- [x] 1.13 S skripto preveri ločenost področij v design.md §6 (nobena pot enega področja ni enaka poti drugega ali znotraj nje med L1–L7); nabor testov in `openspec validate --all --strict` uspejo

## 2. L1 Načrt

- [x] 2.1 CRUD in arhiviranje `/plan/equipment` z If-Match in revizijo; arhiviranje in odstranitev dodelitve znova ustvarita odprte zapadlosti
- [x] 2.2 `/plan/limit-profiles`: seznam, zgodovina, sprememba kot nova različica z razlogom; zavrni manj strogo od `loosest_*`
- [x] 2.3 `/plan/templates`: seznam, podrobnosti z različicami, ustvarjanje, patch (urnik, dodelitev naprav), nova različica iz definicije z opombo o spremembi, arhiviranje; sprememba urnika znova ustvari odprte zapadlosti
- [x] 2.4 `/plan/closed-days` in `/plan/settings` (toleranca za pozni vnos, obvestilo o ustnih informacijah o alergenih)
- [x] 2.5 Strani pod `/plan`: predloge (seznam, plošča z urejevalnikom za vseh devet vrst polj in pravilo trajanja, polja podlage in vira, zgodovina različic), naprave, omejitve (vsaka s povezavo na podlago), dnevi zaprtja, nastavitve
- [x] 2.6 `tests/haccp/plan.test.ts`: ustvarjanje, različice, 403 za zaposlenega, revizijski zapisi, zavrnitev zakonskega profila, dan zaprtja odstrani odprte zapadlosti; `e2e/30-plan.spec.ts`: ustvari napravo, jo dodeli, spremeni omejitev

## 3. L2 Vnos in način postaje

- [x] 3.1 `GET /checks/today` (pokliče `ensureDue`), `GET /checks/templates/:id`, `GET /checks/performers`, `POST /checks/evaluate`
- [x] 3.2 `POST /checks/entries` in `/corrections` prek `recordEntry`; `POST /checks/due/:id/skip`; `POST /checks/files` (vrste slik, 10 MB, hramba `document` z `retain_until` = danes + hramba predloge)
- [x] 3.3 Stran Danes: ploščice, opravljeno in preskočeno, zamujeno (7 dni) z naknadnim vnosom, »Nov vnos«, »Zdaj na vrsti« za vodje (iz števcev in `waiting.ts`)
- [x] 3.4 Plošča vnosa za vseh devet vrst polj (številska tipkovnica, velika gumba da/ne, ura z »zdaj«, fotografija s kamero, `SignaturePad`), sprotna ocena, korak korektivnega ukrepa, osnutek naprave za predloge z dvema časoma
- [x] 3.5 Postopek postaje: izbira izvajalca, tipkovnica PIN, sporočilo o zaklepu; osebna prijava brez izbire
- [x] 3.6 `tests/haccp/capture.test.ts` (v redu, odstopanje zahteva ukrep, pozno, prihodnji čas zavrnjen, dvojni dotik idempotenten, dvakrat opravljena zapadlost → 409, veriga popravkov); `tests/haccp/station.test.ts` (obvezen PIN, napačen PIN, zaklep po 5, odklep); `e2e/31-capture.spec.ts`, `e2e/32-station.spec.ts` pri 390 px

## 4. L3 Evidenca in odstopanja

- [x] 4.1 Seznam `/record/entries` s filtri in kazalcem, podrobnosti z verigo popravkov, `/record/coverage`, `/record/chain/verify`, `/record/files/:id`
- [x] 4.2 Seznam `/deviations`, podrobnosti, patch opombe, naknadna kontrola (ustvari zapadlost), zaključek (zavrne pri odprti naknadni kontroli)
- [x] 4.3 Stran Evidenca (filtri, seznam, plošča z vrednostmi, omejitvami z virom, obema časoma, oznakama poznega vnosa in popravka, značka stanja verige), pregled pokritosti z vrzelmi
- [x] 4.4 Stran Odstopanja (odprta najprej, plošča z ukrepom, naknadno kontrolo in zaključkom)
- [x] 4.5 `tests/haccp/record.test.ts`, `tests/haccp/deviations.test.ts` (403 za zaključek zaposlenega, potek naknadne kontrole, revizijski zapisi); `e2e/33-record.spec.ts`, `e2e/34-deviations.spec.ts`

## 5. L4 Ekipa in dobavitelji

- [x] 5.1 Seznam in podrobnosti `/staff` s stanjem zapadlosti, ustvarjanje (oseba z `is_staff`), patch vključno s povezavo uporabnika, nastavitev in odklep PIN (revidirano, pravila PIN iz `pin.ts`)
- [x] 5.2 CRUD dokazil zaposlenih z datotekami potrdil in podpisov pri osebi, `/staff/due`, `/staff/settings`; izračunane zapadlosti za IfSG (24 ali 12 mesecev) in LMHV (samo ob nastavitvi); opozorilo za tri mesece staro potrdilo
- [x] 5.3 CRUD `/suppliers`, arhiviranje, podrobnosti z vnosi prejema blaga
- [x] 5.4 Stran Ekipa (seznam z oznakami zapadlosti, plošča z dokazili, PIN, povezavo računa) in stran Dobavitelji
- [x] 5.5 `tests/haccp/staff.test.ts` (izračun zapadlosti, preklop cikla, 403, člen 15 vsebuje dokazila), `tests/haccp/suppliers.test.ts`; `e2e/35-team.spec.ts`, `e2e/36-suppliers.spec.ts`

## 6. L5 Alergeni in koncept HACCP

- [x] 6.1 CRUD `/allergens/dishes` z nespremenljivimi različicami, popolnostjo vseh 14 skupin in arhiviranjem; `src/server/pdf/allergens.ts` in `GET /allergens/sheet.pdf`
- [x] 6.2 `/haccp/concept`: pregled, različice, osnutek iz trenutne ali začetne različice, shranjevanje, brisanje, potrditev; `src/server/pdf/concept.ts`
- [x] 6.3 Stran Alergeni (tabela s 14 stolpci, plošča z zgodovino različic; berljivo na postaji) in stran Koncept HACCP (urejevalnik korakov, pogovorno okno za potrditev, seznam različic)
- [x] 6.4 `tests/haccp/allergens.test.ts`, `tests/haccp/concept.test.ts` (CCP potrebuje omejitev, potrjena različica je nespremenljiva, PDF se izriše); `e2e/37-allergens.spec.ts`, `e2e/38-concept.spec.ts`

## 7. L6 Izvoz

- [x] 7.1 `src/server/pdf/inspection.ts`: naslovnica z rezultatom verige in zadnjo zgoščeno vrednostjo, tabele po predlogah z omejitvami in podlago, zamujeni in preskočeni dnevi ter dnevi zaprtja, odstopanja, pregled osebja, neobvezni seznam alergenov in sklic na koncept; številka izvoza iz `number_sequence` vrste `haccp_export`; noga s številko in stranjo x od y
- [x] 7.2 `POST /exports/inspection.pdf` in `GET /exports/checks.csv` (`src/server/haccp-export/csv.ts`), revizija s številko, obdobjem, zadnjo zgoščeno vrednostjo in SHA-256
- [x] 7.3 Povezave za pregled: ustvarjanje (žeton enkrat), seznam, preklic; javna `/inspect/:token` in `/inspect/:token/inspection.pdf` omejena na obseg povezave, 410 ob poteku ali preklicu, omejitev pogostosti in revizija
- [x] 7.4 Stran Izvoz (obdobje, predloge, možnosti, upravljanje povezav) in javna stran pregleda `/pruefung/:token`
- [x] 7.5 `tests/haccp/export.test.ts` (PDF vsebuje oznaki poznega vnosa in popravka, omejitev 366 dni, revizijska razlika), `tests/haccp/inspect.test.ts` (obseg, potek, preklic); `e2e/40-export.spec.ts`

## 8. L7 Paketi, začetna nastavitev in predstavitev

- [x] 8.1 Sedem paketov v `src/server/packs/` s predlogami iz design.md §7, na novo oblikovanimi iz zakonov, aktov EU in informativnega lista BfR, vsaka predloga in omejitev s podlago in virom https; začetne predloge konceptov; povezave za nadaljnje branje; registracija v `index.ts`
- [x] 8.2 `/packs`, `/packs/:key`, `/packs/:key/install`, `/onboarding`, `/onboarding/complete`
- [x] 8.3 Čarovnik `/einrichtung`: vrsta obrata, predlogi naprav, dnevi zaprtja, osebje, zaključek na strani Danes
- [ ] 8.4 Polnjenje predstavitvenih podatkov v `src/server/demo/seed.ts` prek javnega API: Demo-Imbiss s 14 dnevi vnosov, vključno z odprtim in zaključenim odstopanjem, poznim in popravljenim vnosom, osebjem s PIN, dobavitelji, jedmi in potrjenim konceptom
  - Odprto: vsebina obstaja in je testirana, vendar se zapisuje s Kysely ter `audit()` in `recordEntry` mehanizma (pretekli dnevi s premikom procesne ure), ne prek javnih poti.
- [x] 8.5 `tests/haccp/packs.test.ts` (vsak paket se razčleni, vsaka omejitev ima podlago in vir https, noben ključ predloge ni podvojen, ponovna namestitev samo dodaja), `tests/haccp/onboarding.test.ts`, `tests/demo.test.ts` (veriga v redu); `e2e/41-onboarding.spec.ts`, `e2e/60-demo-start.spec.ts`

## 9. L8 Integracija (samostojno, nazadnje)

- [x] 9.1 Združi L1–L7 po vrstnem redu področij, uporabi opombe `HANDOFF-*.md`, razreši spore
- [x] 9.2 Celoten nabor: typecheck, lint, vitest, vse specifikacije e2e vključno z dostopnostjo na vsaki novi poti
- [x] 9.3 `e2e/50-haccp-happy-path.spec.ts`: čarovnik (okrepčevalnica), vnos temperature znotraj omejitve, vnos zunaj omejitve s korektivnim ukrepom, zaključek odstopanja, izvoz PDF in preverjanje odstopanja ter »Kette intakt« (izvedeno s paketom restavracije, kot je zahtevala naloga L8; teče na lastnem strežniku s prazno bazo)
- [x] 9.4 Odločitev o Overview.tsx (odprto vprašanje 6), posodobitev omemb v `MODULES.md`, `README.md`, `docs/BUILDING-A-PRODUCT.md`; `openspec validate --all --strict`
