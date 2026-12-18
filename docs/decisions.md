# Dnevnik odločitev

Odločitve ob izločitvi osnove iz OpenVerein (`a90c228`), december 2026. Starejše odločitve o tehnologijah so v `docs/adr/`, odločitve o razvoju društva pa v repozitoriju OpenVerein.

| Odločitev | Utemeljitev |
|---|---|
| Nova zgodovina Git, ohranjena licenca AGPL-3.0-only, izvor v `NOTICE`. | Zahteva; zgodovina OpenVerein vsebuje veliko društvene logike. |
| Člani postanejo generična tabela `person` (fizična oseba ali organizacija, stik, naslov, datum rojstva, opomba, lastna polja, aktivno/arhivirano). Brez članske številke, skupin in oddelkov. | Vseh pet izdelkov potrebuje posameznike (starši, oskrbovanci, upravičenci do groba, lovski družbeniki, zaposleni). Skupine in oddelki so bili vezani na društvo; izdelek jih lahko zgradi po svoje. |
| Vgrajene vloge: skrbnik, sodelavec, bralec. Moduli: persons, communication, documents, settings, audit, exports, api. | Najmanjši nabor za smiselno preverjanje vlog, omejitev polj in napadov. |
| `MFA_MODULES` je prazen, skrbniki pa dobijo poziv za drugi faktor, ki je zahtevan pri kritičnih dejanjih (računi, vloge, ključi API, celoten izvoz, OIDC). | Brez finančnih modulov ga ni treba zahtevati pri vsaki zahtevi; izdelek določi svoje občutljive module. |
| Identiteta izdelka samo v `src/shared/brand.ts` in `tokens.css`; logotip in barve posamezne organizacije so odstranjeni. | Zahteva: izdelek ima eno znamko, ne znamke za vsako stranko. |
| Tehnične predpone `ov_` (piškotek `ov_session`, sprožilniki in funkcije SQL) ostanejo. | Preimenovanje uporabnikom ne koristi in oteži prevzem popravkov iz OpenVerein. Vidna imena (glave spletnih kavljev `x-openapp-*`, HKDF in zaklepi `openapp:`) so preimenovana. |
| Ena osnovna migracija `0001_baseline.sql` namesto 106 migracij. | Zahteva; ustvarjena iz sheme po vseh migracijah OpenVerein brez društvenih tabel. |
| Pisma (`POST /letters`) ostanejo kot primer PDF in pisemske glave; sistemska e-pošta le za povabilo in ponastavitev gesla. | Druge sistemske predloge so pripadale odstranjenim modulom. |
| `POST /persons` je idempotenten (obvezen Idempotency-Key). | Mehanizem idempotentnosti ostane uporabljen in testiran. |
| Spletni kavlji ostanejo s temami person, task in file. | Generično in koristno za integracije. |
| Shranjeni pogledi ostanejo kot `person-views`; pregled nudi `GET /overview/counts` (lastne naloge, koraki nastavitve). | Generični ostanek društvenega pregleda. |
| `seed:accounts` ustvari le manjkajoče in ne spreminja računov ali gesel; pri `MULTI_TENANT` ne deluje. | Idempotentno in varno pri ponovnih namestitvah; gesla se nikoli ne izpišejo. |
| Strežnik ob zagonu izvede migracije; slika ne potrebuje posebnega ukaza. Preverjanje zdravja `GET /api/v1/health`, tudi kot Docker `HEALTHCHECK`. | En način zagona za Coolify, Compose in lokalno okolje. |
| Indeksiranje je prepovedano z glavo in metapodatkom, razen pri `ALLOW_INDEXING=true`. | Testne in predprodukcijske namestitve naj ne končajo v iskalnikih. |
| `ovctl`, aplikacije Capacitor, strežnik MCP, žetoni pomočnikov, vtičniki in priročniki so bili odstranjeni iz osnove. | Delovanje s Compose in Coolify je opisano v `docs/operations.md`. |
| Poti seznamov (`/personen/:id?`, `/kommunikation/:id?`, `/dokumente/:id?`) so posamezne poti z neobveznim ID. | Pri dveh poteh je React Router ob zaprtju plošče znova zgradil seznam in izgubil iskanje; težavo je našel test E2E. |
| Lokalna vrata: aplikacija 3400 (E2E 3401), Postgres 55440 za teste (vsebnik `openapps-pg`), `docker-compose.yml` na 55441 / 11126 / 18126. | Brez kolizij z OpenVerein (3300, 54329, 11025, 18025) ali skupnim `openapps-pg`. To je zgodovinski zapis odločitve. |
| vitest z največ 4 delavci, Playwright z 1. | Specifikacije E2E si delijo bazo in se izvajajo zaporedno; 1 je manj od zgornje meje 2. Prenosnik je ob vzporednih paketih že zmrznil. |
| OpenSpec vsebuje le na novo zapisane specifikacije ohranjenih zmožnosti; zgodovina sprememb (`changes/archive`) je odstranjena. | Stare zahteve so opisovale društvo; specifikacije so preverjene proti kodi, ne samo preimenovane. |
