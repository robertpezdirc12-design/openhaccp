## 1. F0 Temelji

- [x] 1.1 Zagotovi, da test izhodne vrste obvestil ni odvisen od ure dneva
- [x] 1.2 Napiši predlog, zasnovo (odločitve D13 do D19, pogodbe, tabela področij) in delta specifikacije; `openspec validate --all --strict` uspe
- [x] 1.3 Premakni aplikacijo pod `/app`: osnovna pot usmerjevalnika, osnova Vite, streženje statičnih datotek, storitveni delavec in obseg, manifest, lupina brez povezave, povezave v e-pošti in odgovorih API (povabilo, ponastavitev gesla, odjava, pregled, obvestila, naloge), povratne poti OIDC, pripomočki e2e in vse specifikacije e2e
- [x] 1.4 Mesto za pristajalno stran na `/` z minimalnim nadomestnim besedilom v nemščini in angleščini, preklopom `?lang=`, preusmeritvijo na nastavitev, `%CONTACT_URL%` in glavami za indeksiranje po D14
- [x] 1.5 Jezikovna infrastruktura: migracija 0014, `EN_HOSTS` (konfiguracija in tri datoteke compose), `/config.language`, `Me.uiLanguage`, `PUT /api/v1/language`, `req.uiLang`, vmesnika katalogov spleta in strežnika z datoteko po področju, prevod težav po kodi, `LangSwitch` v lupini, mobilnem meniju in na prijavnih straneh
- [x] 1.6 Ogrodje MCP: `/mcp`, končne točke OAuth in odkrivanja odgovorijo s 501, registriran `agentRoutes`, nadomestna stran Pomočniki in vnos v nastavitvah, pot `/app/verbinden`, dodan `@modelcontextprotocol/sdk`, rezervirane številke migracij
- [x] 1.7 Domena `haccp.saas-killer.de` povsod; lokalna pot odstranjena iz `haccp-core/design.md`
- [x] 1.8 Nadomestne datoteke za vsa področja (katalogi, ogrodje pomočnikov, datoteke pristajalne strani)

## 2. L1 Pristajalna stran

- [x] 2.1 Nemška in angleška pristajalna stran v `src/landing/` (statični HTML, `landing.css` z žetoni), najprej telefon, »Odpri predstavitev« kot glavna pot
- [x] 2.2 Načrtovane cene gostovane različice iz podatkov o konkurentih, označene kot načrtovane, zanimanje samo prek `%CONTACT_URL%`
- [x] 2.3 Razdelek o strežniku MCP (stavek o vtičniku sledi pri 7.2, ko vtičnik obstaja)
- [x] 2.4 `tests/landing.test.ts`, `e2e/80-landing.spec.ts`, posnetki zaslona pri 390 in 1280 px

## 3. L2 Strežnik MCP

- [x] 3.1 Prenesi žetone, strežnik MCP in OAuth iz OpenVerein v `src/server/agents/` (produktno nevtralno), migraciji 0015 in 0016
- [x] 3.2 Poti API za osebne žetone, preklic, dnevnik klicev in soglasje OAuth
- [x] 3.3 Stran nastavitev Pomočniki in stran za soglasje `/app/verbinden`, besedila v katalogih pomočnikov (de, en)
- [x] 3.4 Pravila predstavitvenega načina za pomočnike
- [x] 3.5 Testi (`tests/agents/`), `e2e/81-agents.spec.ts`, `docs/agents.md`

## 4. L3 Angleščina: lupina in strani platforme

- [x] 4.1 Lupina, navigacija, ukazna paleta, prijava, nastavitev, povabilo in ponastavitev gesla v katalogu lupine
- [x] 4.2 Strani z nastavitvami in strani platforme (osebe, dokumenti, naloge, komunikacija, pregled)
- [x] 4.3 Datumi in števila oblikovani v jeziku vmesnika
- [x] 4.4 Testi, `e2e/62-english-shell.spec.ts`, posnetki zaslona

## 5. L4 Angleščina: strani HACCP in zbirka komponent

- [x] 5.1 Vsaka stran pod `src/web/pages/haccp/` in zbirka komponent v katalogu izdelka
- [x] 5.2 Privzeti jezik vnosa za osebne račune sledi jeziku vmesnika; profili postaj ostanejo nespremenjeni
- [x] 5.3 Testi, `e2e/63-english-haccp.spec.ts`, posnetki zaslona

## 6. L5 Angleščina: strežniška besedila

- [x] 6.1 Dokumenti o težavah in validacijska sporočila v strežniškem katalogu
- [x] 6.2 Sistemska e-pošta in obvestila v jeziku prejemnika
- [x] 6.3 PDF in izvozi CSV/XLSX v jeziku vlagatelja zahteve, pravna podlaga navedena kot v nemščini
- [x] 6.4 `tests/english-server.test.ts`

## 7. Integracija, vtičnik, ogrodje

- [x] 7.1 Uporabi predajne opombe, zaženi celoten nabor testov, posodobi README, dokumentacijo in ta seznam nalog
- [ ] 7.2 Vtičnik Claude pod `plugins/openhaccp/` z `.claude-plugin/marketplace.json`
- [ ] 7.3 Kopiraj produktno nevtralne dele v skupno ogrodje
