# OpenHACCP

Brezplačna odprtokodna spletna aplikacija za evidence lastne kontrole HACCP v majhnih živilskih obratih: restavracijah, okrepčevalnicah, kavarnah, pekarnah, mesnicah, pri dostavi hrane, v menzah, vrtcih, šolah in kmetijskih trgovinah. Ekipa na telefonu ali stenski tablici beleži temperature hlajenja in sredice, prejem blaga, čiščenje, škodljivce, olje za cvrtje in higienska usposabljanja. Nastaviš načrte kontrol, spremljaš zamude in odstopanja z ukrepi ter pripraviš PDF za pregled.

## Funkcije

- **Danes:** zapadle kontrole v karticah; omejitve s pravno podlago in obvezni takojšnji ukrepi pri odstopanjih. Stenska postaja uporablja ime in PIN. Podprti so zaključevanje območij, obhodi naprav, prijave dogodkov s fotografijo, kontrolni seznami z možnostjo »ne velja«, enkratne in prestavljene kontrole.
- **Brez povezave:** aplikacijo lahko dodaš na začetni zaslon. Ob prekinitvi omrežja se vnosi shranijo v napravi in pošljejo ob naslednji povezavi z oznako vnosa brez povezave. PIN postaje se shrani šifriran; drugi podatki vnosa niso dodatno šifrirani v aplikaciji. Zavrnjene vnose lahko znova pošlješ ali zavržeš z razlogom.
- **Jeziki vnosa:** nemščina, angleščina, slovenščina, turščina, poljščina, romunščina, ukrajinščina in arabščina (od desne proti levi), po osebi ali postaji. Prevodov še niso pregledali materni govorci.
- **Lokacije in območja:** več poslovalnic z napravami, dnevi zaprtja in postajami; evidence in izvoz lahko omejiš na lokacijo.
- **Senzorji:** meritve prek `POST /api/v1/ingest/readings` lahko zaključijo odprto kontrolo; trajno previsoka temperatura sproži alarm in ročno meritev.
- **E-pošta:** obvestila o odstopanjih, opomniki, dnevna poročila, eskalacije, alarmi senzorjev in potek dokumentov; posamezne vrste lahko izklopiš.
- **Ogledi obrata** s seznamom pomanjkljivosti, roki in odgovornimi osebami.
- **Evidence:** čas meritve in vnosa, izvajalec, omejitev in vir. Popravki ostanejo vidni; vnosi se ne prepisujejo ali brišejo. Zgoščene vrednosti SHA-256 povezujejo vnose v verigo, katere preverjanje odkrije naknadne spremembe ali izbris. Pogled vrzeli pokaže zamujene kontrole.
- **Odstopanja**, naknadne kontrole, načrt, naprave, omejitve, dnevi zaprtja, ekipa in PIN-i, dobavitelji, 14 skupin alergenov in različice koncepta HACCP.
- **Izvoz:** PDF za nadzor z dogodki, pomanjkljivostmi in alarmi, CSV, XLSX, papirni obrazec za izredne razmere in časovno omejene povezave za pregled brez računa, tudi po lokacijah. Slovenska CSV in XLSX uporabljata slovenske prikazne oznake (tudi da/ne in izid); vrstni red stolpcev in številčne vrednosti ostanejo enaki. Za obstoječe avtomatizacije je mogoče zahtevati nemški izvoz z `language=de`.
- **Nastavitev:** sedem začetnih paketov za restavracije, okrepčevalnice, prodajo iz vozila, pekarne, mesnice, skupinsko prehrano in kmetijske trgovine.

**Predstavitev:** https://haccp.saas-killer.de/app/anmelden — izmišljen obrat, dva javna računa, prijava z enim dotikom in ponastavitev vsakih 24 ur. Ne vnašaj resničnih podatkov.

> **Omejitve in predloge so privzete vrednosti z navedenimi viri, ne pravni nasvet.** Ne nadomeščajo lastnega načrta HACCP in posvetovanja s pristojnim organom. Pred uporabo preveri vsako omejitev in jo prilagodi živilom, navodilom proizvajalca in postopkom. Za varnost živil in lastno kontrolo je odgovoren obrat (člen 17 Uredbe (ES) št. 178/2002, člen 5 Uredbe (ES) št. 852/2004). OpenHACCP ni uradno pregledan ali certificiran. Prevodi ohranjajo nemško in evropsko pravno podlago ter niso prilagoditev slovenski zakonodaji.

Navodila za obrat: [docs/anleitung.md](docs/anleitung.md). Sodelovanje in prijava napak: [CONTRIBUTING.md](CONTRIBUTING.md).

## Jeziki

Vmesnik podpira nemščino, angleščino in slovenščino; pri vnosu kontrol so na voljo tudi dodatni jeziki. Gostitelji v `EN_HOSTS` privzeto uporabljajo angleščino, drugi nemščino, uporabnik pa lahko jezik zamenja. Dokumenti in predloge temeljijo na isti evropski in nemški zakonodaji. Novi osnutek koncepta HACCP se pri slovenski izbiri ustvari v slovenščini; že shranjeni ali spremenjeni koncepti se samodejno ne prepisujejo in ohranijo jezik nastanka.

Izbirni [slovenski začetni osnutek in nastavitev nastanitve brez živilskih predlog](docs/slovenia-starter.md) sta ločena od prevodov nemških paketov; ne predstavljata strokovno potrjenega ali celovitega načrta HACCP. Slovenski začetni osnutek ne ustvari koncepta HACCP.

## Pomočniki UI in MCP

Strežnik MCP na `/mcp` omogoča povezavo pomočnikov prek OAuth ali osebnega žetona. Pomočnik ima samo pravice povezane osebe: lahko na primer prebere dnevno stanje in zabeleži trenutno meritev z ukrepom, ne more pa vnašati za nazaj. Povezave in klice vidiš pod Nastavitve → Pomočniki. Podrobnosti in varstvo podatkov: [docs/agents.md](docs/agents.md).

```sh
claude mcp add --transport http openhaccp https://haccp.saas-killer.de/mcp
```

### Vtičnik Claude

Vtičnik `openhaccp` različice 0.1.0 poveže Claude Code s strežnikom `/mcp` in ponuja dnevno stanje, narekovanje kontrole, pripravo na nadzor, tedenski pregled in nastavitev iz paketa predlog.

```
/plugin marketplace add krautdawg/openhaccp
/plugin install openhaccp@openhaccp
```

Na poziv vnesi naslov svoje namestitve ali predstavitve `https://haccp.saas-killer.de`, nato pod `/mcp` → `openhaccp` dovoli branje oziroma branje in vnos. Nastavitve spremeniš z `/plugin configure openhaccp@openhaccp`, povezavo pa prekineš pod Nastavitve → Pomočniki. Podrobnosti: [plugins/openhaccp/README.md](plugins/openhaccp/README.md).

## Lastno gostovanje

```sh
git clone https://github.com/krautdawg/openhaccp && cd openhaccp
install -m 600 /dev/null deploy/.env
# V deploy/.env nastavi DOMAIN, POSTGRES_PASSWORD, DATA_KEY (openssl rand -base64 32), SMTP_URL in MAIL_FROM
docker compose -f deploy/compose.yml --env-file deploy/.env up -d --build
# Odpri https://<DOMAIN>/app/ in ustvari organizacijo.
```

Podrobnosti o Coolify, varnostnih kopijah, posodobitvah, posredniškem strežniku in podatkih upravljavca: [docs/operations.md](docs/operations.md).

## Gostovana različica

Gostovana storitev je namenjena podjetjem (§ 14 BGB): 12 € neto na lokacijo na mesec in 19 % nemškega DDV (14,28 € bruto), vse funkcije, neomejeno zaposlenih in naprav, mesečna odpoved. [14-dnevni brezplačni preizkus](https://start.haccp.saas-killer.de/signup?lang=en) brez plačilnih podatkov.

Zgrajeno na osnovi OpenApp, izpeljani iz [OpenVerein](https://github.com/KI-Klub-Werder-e-V/openverein) (`a90c228`, `MODULES.md`). Izvorna koda: https://github.com/krautdawg/openhaccp. Licenca: [AGPL-3.0-only](LICENSE), izvor: [NOTICE](NOTICE).

## Tehnologije

Node 24 neposredno izvaja TypeScript, Fastify 5 in zod, Kysely in pg s PostgreSQL 18, React 19 in Vite, CSS z oblikovnimi žetoni, vitest, Playwright in ena slika Docker.

## Windows brez Dockerja

Za Windows x64 je pripravljen postopek za izdelavo `OpenHACCP.exe`, ki ob prvem zagonu sam pripravi priložena Node.js in PostgreSQL. Docker in ločene namestitve niso potrebni. Paket zgradi GitHub Actions (**Windows x64**); zagon in varnostne kopije so opisani v [windows/WINDOWS.md](windows/WINDOWS.md). Dostop je omejen na lokalni računalnik.

## Lokalni zagon

```sh
cp .env.example .env              # Preveri vrednosti; skrivnosti ne objavljaj v Gitu.
npm ci
npm run dev                       # Zažene Postgres in Mailpit (Docker Compose), migracije, API in Vite.
```

Aplikacija: http://localhost:5173/app/ (Vite posreduje `/api` na 3401). Pristajalna stran po `npm run build`: http://localhost:3401/ (besedila v `src/landing/`). Dokumentacija API: http://localhost:3401/api/docs.

Ob prvem obisku ustvariš organizacijo in skrbnika. Brez klikanja: `ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run seed:accounts`, po želji tudi `TEST_EMAIL`/`TEST_PASSWORD`. Z `SEED_DEMO_DATA=true` organizacija dobi vzorčno kuhinjo s 14 dnevi vnosov, območji, dogodkom, ogledom s pomanjkljivostjo, senzorjem in dokumentom, ki kmalu poteče; ponovni zagon doda samo manjkajoče. Javna predstavitev: `DEMO_MODE=true npm run seed:demo`.

## Povezava senzorja

Pod **Senzorji** ustvari senzor za napravo in enkrat prejmeš žeton. Prehod pošilja vrednosti (največ 120 zahtev na minuto, 256 KB na zahtevo, meritve do 7 dni stare):

```sh
curl -X POST https://haccp.example.org/api/v1/ingest/readings \
  -H "Authorization: Bearer ohs_…" -H "Content-Type: application/json" \
  -d '{"readings":[{"at":"2026-12-15T08:00:00Z","value":4.2}]}'
```

## Preverjanje

```sh
npm run typecheck
npm run lint
npm test                          # vitest potrebuje Postgres (TEST_DATABASE_URL) in Mailpit
npm run test:e2e                  # Playwright zgradi in zažene aplikacijo
npm run build && docker build -t openhaccp .
# Docker potrebuje DATABASE_URL, DATA_KEY (naključen, shrani z varnostnimi kopijami) in PUBLIC_URL.
npx @fission-ai/openspec validate --all --strict
```

Vedno zaženi samo en testni paket hkrati.

## Razvoj izdelka

[docs/BUILDING-A-PRODUCT.md](docs/BUILDING-A-PRODUCT.md) opisuje preimenovanje in dodajanje modula, [AGENTS.md](AGENTS.md) pravila za ljudi in pomočnike, [docs/decisions.md](docs/decisions.md) odločitve in [docs/operations.md](docs/operations.md) namestitev ter delovanje.
