---
name: openspec-propose
description: Predlagaj novo spremembo in v enem koraku ustvari vse artefakte, vključno z zasnovo, specifikacijami in nalogami za izvedbo.
allowed-tools: Bash(openspec:*)
license: MIT
compatibility: Zahteva ukazno orodje openspec.
metadata:
  author: openspec
  version: "1.0"
  generatedBy: "1.6.0"
---

Predlagaj novo spremembo: ustvari spremembo in vse artefakte v enem koraku.

Ustvaril bom spremembo z artefakti:
- proposal.md (kaj in zakaj)
- design.md (kako)
- tasks.md (koraki izvedbe)

Ko je pripravljeno za izvedbo, zaženi /opsx:apply.

---

**Izbira shrambe:** Če uporabnik navede shrambo (samostojen repozitorij OpenSpec, registriran na tem računalniku) ali delo poteka v njej, za odkrivanje registriranih ID-jev zaženi `openspec store list --json`, nato pri ukazih za branje ali pisanje specifikacij in sprememb (`new change`, `status`, `instructions`, `list`, `show`, `validate`, `archive`, `doctor`, `context`) dodaj `--store <id>`. Drugi ukazi zastavice ne sprejmejo. Namigi ukazov jo že vsebujejo; ohrani jo pri nadaljnjih ukazih. Brez shrambe ukazi delujejo na najbližjem lokalnem korenu `openspec/`.

**Vhod**: Uporabnikova zahteva naj vsebuje ime spremembe (kebab-case) ALI opis, kaj želi zgraditi.

**Koraki**

1. **Če ni jasnega vhoda, vprašaj, kaj želi zgraditi**

   Z orodjem **AskUserQuestion** (odprto vprašanje, brez vnaprej določenih možnosti) vprašaj:
   > »Na kateri spremembi želiš delati? Opiši, kaj želiš zgraditi ali popraviti.«

   Iz opisa izpelji ime v kebab-case (npr. »dodaj avtentikacijo uporabnikov« → `add-user-auth`).

   **POMEMBNO**: NE nadaljuj, dokler ne razumeš, kaj želi uporabnik zgraditi.

2. **Ustvari mapo spremembe**
   ```bash
   openspec new change "<name>"
   ```
   To v načrtovalskem mestu, ki ga določi CLI, ustvari ogrodje spremembe z `.openspec.yaml`.

3. **Pridobi vrstni red izdelave artefaktov**
   ```bash
   openspec status --change "<name>" --json
   ```
   Razčleni JSON in pridobi:
   - `applyRequires`: seznam ID-jev artefaktov, potrebnih pred izvedbo (npr. `["tasks"]`)
   - `artifacts`: seznam vseh artefaktov z njihovimi stanji in odvisnostmi
   - `planningHome`, `changeRoot`, `artifactPaths` in `actionContext`: kontekst poti in obsega. Uporabi jih, namesto da predpostavljaš lokalne poti repozitorija.

4. **Ustvarjaj artefakte po vrsti, dokler niso pripravljeni za izvedbo**

   Za spremljanje napredka uporabi orodje **TodoWrite**.

   Artefakte obdeluj po vrstnem redu odvisnosti (najprej brez čakajočih odvisnosti):

   a. **Za vsak artefakt s stanjem `ready` (odvisnosti izpolnjene)**:
      - Pridobi navodila:
        ```bash
        openspec instructions <artifact-id> --change "<name>" --json
        ```
      - JSON navodil vsebuje:
        - `context`: ozadje projekta (omejitve zate; NE vključuj ga v izhod)
        - `rules`: pravila posameznega artefakta (omejitve zate; NE vključuj jih v izhod)
        - `template`: struktura izhodne datoteke
        - `instruction`: navodila sheme za to vrsto artefakta
        - `resolvedOutputPath`: določena pot ali vzorec za zapis artefakta
        - `dependencies`: dokončani artefakti za branje konteksta
      - Za kontekst preberi vse dokončane datoteke odvisnosti
      - Ustvari datoteko artefakta s strukturo `template` in jo zapiši v `resolvedOutputPath`
      - `context` in `rules` upoštevaj kot omejitve, vendar ju NE kopiraj v datoteko
      - Na kratko pokaži napredek: »Ustvarjeno: <artifact-id>«

   b. **Nadaljuj, dokler niso dokončani vsi artefakti `applyRequires`**
      - Po vsakem ustvarjenem artefaktu znova zaženi `openspec status --change "<name>" --json`
      - Preveri, ali ima vsak ID iz `applyRequires` v seznamu artefaktov `status: "done"`
      - Ustavi se, ko so vsi artefakti `applyRequires` dokončani

   c. **Če artefakt potrebuje uporabnikov odgovor** (nejasen kontekst):
      - Z orodjem **AskUserQuestion** razjasni vprašanje
      - Nato nadaljuj ustvarjanje

5. **Pokaži končno stanje**
   ```bash
   openspec status --change "<name>"
   ```

**Izhod**

Po dokončanju vseh artefaktov povzemi:
- Ime in mesto spremembe
- Seznam ustvarjenih artefaktov s kratkimi opisi
- Kaj je pripravljeno: »Vsi artefakti so ustvarjeni! Pripravljeno za izvedbo.«
- Poziv: »Za začetek dela na nalogah zaženi `/opsx:apply` ali me prosi za izvedbo.«

**Smernice za ustvarjanje artefaktov**

- Za vsako vrsto artefakta upoštevaj polje `instruction` iz `openspec instructions`
- Shema določa vsebino vsakega artefakta; upoštevaj jo
- Pred ustvarjanjem novih za kontekst preberi artefakte odvisnosti
- Uporabi `template` kot strukturo izhodne datoteke in izpolni njene razdelke
- **POMEMBNO**: `context` in `rules` sta omejitvi ZATE, ne vsebina datoteke
  - Blokov `<context>`, `<rules>`, `<project_context>` NE kopiraj v artefakt
  - Usmerjajo pisanje, vendar se nikoli ne smejo pojaviti v izhodu

**Varovala**
- Ustvari VSE artefakte, potrebne za izvedbo (kot jih določa `apply.requires` v shemi)
- Pred ustvarjanjem novega artefakta vedno preberi artefakte odvisnosti
- Če je kontekst bistveno nejasen, vprašaj uporabnika; sicer raje sprejmi razumne odločitve in nadaljuj
- Če sprememba s tem imenom že obstaja, vprašaj, ali želi uporabnik nadaljevati z njo ali ustvariti novo
- Pred nadaljevanjem po vsakem zapisu preveri, da datoteka artefakta obstaja
