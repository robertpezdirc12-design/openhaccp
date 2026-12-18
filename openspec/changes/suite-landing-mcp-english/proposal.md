## Why

OpenHACCP je javno dostopen kot predstavitev, vendar obiskovalec pristane neposredno na prijavi: nič ne pove, kaj aplikacija je, da je odprtokodna ali da je načrtovana gostovana različica. Aplikacija govori samo nemško, čeprav zbirka deluje tudi na angleški domeni. Pomočniki (Claude in drugi odjemalci MCP) je ne morejo uporabljati kot OpenVerein in VergabeMeister. Vsaka aplikacija zbirke SaaS Killer bo potrebovala iste dele (mesto za pristajalno stran, dva jezika vmesnika, strežnik MCP), zato so tu zgrajeni produktno nevtralno in pozneje kopirani v skupno ogrodje.

## What Changes

- **NEZDRUŽLJIVA SPREMEMBA (URL)**: enostranska aplikacija se premakne pod `/app` (prijava `/app/anmelden`, Danes `/app/`); `/` postane pristajalna stran. API (`/api/v1`, `/api/docs`) in MCP (`/mcp`) ostaneta na mestu. Stare korenske poti se ne preusmerijo. Sledijo storitveni delavec, manifest, e-poštne povezave, povabilo, ponastavitev gesla, odjava od obvestil in povezave za pregled.
- **Pristajalna stran** na `/`: statični HTML po jeziku z lastnim CSS na oblikovnih žetonih, potjo »Odpri predstavitev« v predstavitev, načrtovanimi cenami gostovane različice (zanimanje samo prek kontaktne povezave, brez plačila in obrazca) in razdelkom o strežniku MCP. Indeksiranje samo z `ALLOW_INDEXING=true`; `/app` in API vedno odgovorita z noindex.
- **Dva jezika vmesnika** (de, en) v eni namestitvi: privzeti jezik gostitelja iz `EN_HOSTS`, preklop v lupini in pri prijavi, izbira shranjena po napravi in računu. Besedilni katalogi za spletno aplikacijo in strežnik (težave, pošta, PDF, izvozi). Angleška različica ohrani pravno podlago EU in Nemčije. Sedem jezikov vnosa ostane nespremenjenih.
- **Strežnik MCP** po zgledu OpenVerein: `/mcp` z OAuth 2.1 (dinamična registracija, PKCE) in osebnimi žetoni, orodja iz metapodatkov poti API, vsak klic s pravicami osebe, ki je vzpostavila povezavo, stran z nastavitvami »Pomočniki« s povezavami, klici in preklicem.
- **Vtičnik Claude** v tem repozitoriju (`plugins/openhaccp/`, `.claude-plugin/marketplace.json`).
- **Ogrodje**: osnovna pot, mesto za pristajalno stran, jezikovni okvir, strežnik MCP in prijava v predstavitev ostanejo brez izrazov in uvozov HACCP, da jih je mogoče nespremenjene kopirati v skupno ogrodje.
- Domena: `haccp.saas-killer.de` povsod nadomesti stari naslov.

Ni vključeno v to spremembo, z razlogi:

- **Nakup gostovane različice** (blagajna, obračun, Stripe): ponudba je prikazana, ne prodajana; plačila obravnava ločena veja SaaS.
- **Prilagoditev angleške različice pravu Združenega kraljestva ali ZDA**: izdelek dokumentira obveznosti EU in Nemčije; angleško besedilo je prevod.
- **Več jezikov vmesnika**: okvir jih omogoča; prevodi in stroški pregleda pridejo pozneje.
- **Prevajanje predstavitvenih podatkov in paketov predlog**: predstavitveni podatki ostanejo kot vneseni; besedila paketov že imajo prevode za vnos.
