---
name: "OPSX: Archive"
description: Arhiviraj dokončano spremembo v poskusnem delovnem toku
allowed-tools: Bash(openspec:*)
category: Workflow
tags: [workflow, archive, experimental]
---

Arhiviraj dokončano spremembo v poskusnem delovnem toku.

**Izbira shrambe:** Če uporabnik navede shrambo (samostojen repozitorij OpenSpec, registriran na tem računalniku) ali delo poteka v njej, za odkrivanje registriranih ID-jev zaženi `openspec store list --json`, nato pri ukazih za branje ali pisanje specifikacij in sprememb (`new change`, `status`, `instructions`, `list`, `show`, `validate`, `archive`, `doctor`, `context`) dodaj `--store <id>`. Drugi ukazi zastavice ne sprejmejo. Namigi ukazov jo že vsebujejo; ohrani jo pri nadaljnjih ukazih. Brez shrambe ukazi delujejo na najbližjem lokalnem korenu `openspec/`.

**Vhod**: Ime spremembe lahko navedeš za `/opsx:archive` (npr. `/opsx:archive add-auth`). Če manjka, preveri, ali ga je mogoče sklepati iz pogovora. Če je nejasno ali dvoumno, MORAŠ uporabnika vprašati med razpoložljivimi spremembami.

**Koraki**

1. **Če ime spremembe ni podano, vprašaj za izbiro**

   Zaženi `openspec list --json` za seznam razpoložljivih sprememb. Uporabniku omogoči izbiro z orodjem **AskUserQuestion**.

   Pokaži samo aktivne spremembe (ne že arhiviranih). Če je na voljo, za vsako navedi uporabljeno shemo.

   **POMEMBNO**: Spremembe NE ugibaj in je ne izberi samodejno. Izbiro vedno prepusti uporabniku.

2. **Preveri dokončanost artefaktov**

   Zaženi `openspec status --change "<name>" --json` in iz JSON razberi:
   - `schemaName`: uporabljeni delovni tok
   - `planningHome`, `changeRoot`, `artifactPaths` in `actionContext`: kontekst poti in obsega
   - `artifacts`: seznam artefaktov z njihovim stanjem (`done` ali drugo)

   **Če kateri od artefaktov ni `done`:**
   - Prikaži opozorilo s seznamom nedokončanih artefaktov
   - Uporabnika vprašaj za potrditev nadaljevanja
   - Nadaljuj, če uporabnik potrdi

3. **Preveri dokončanost nalog**

   Preberi datoteko nalog (običajno `tasks.md`) in preveri nedokončane naloge.

   Preštej naloge z `- [ ]` (nedokončano) in `- [x]` (dokončano).

   **Če najdeš nedokončane naloge:**
   - Prikaži opozorilo s številom nedokončanih nalog
   - Uporabnika vprašaj za potrditev nadaljevanja
   - Nadaljuj, če uporabnik potrdi

   **Če datoteke nalog ni:** Nadaljuj brez opozorila o nalogah.

4. **Oceni stanje sinhronizacije delta specifikacij**

   Z `artifactPaths.specs.existingOutputPaths` iz JSON stanja preveri delta specifikacije. Če jih ni, nadaljuj brez vprašanja o sinhronizaciji.

   **Če delta specifikacije obstajajo:**
   - Vsako primerjaj z ustrezno glavno specifikacijo v `openspec/specs/<capability>/spec.md`
   - Ugotovi, katere spremembe bi se uporabile (dodatki, spremembe, odstranitve, preimenovanja)
   - Pred vprašanjem pokaži skupni povzetek

   **Možnosti vprašanja:**
   - Če so spremembe potrebne: »Sinhroniziraj zdaj (priporočeno)«, »Arhiviraj brez sinhronizacije«
   - Če je že sinhronizirano: »Arhiviraj zdaj«, »Vseeno sinhroniziraj«, »Prekliči«

   Če uporabnik izbere sinhronizacijo, uporabi orodje Task (subagent_type: "general-purpose", poziv: "Use Skill tool to invoke openspec-sync-specs for change '<name>'. Delta spec analysis: <include the analyzed delta spec summary>"). Nato nadaljuj z arhiviranjem ne glede na izbiro.

5. **Arhiviraj**

   Če še ne obstaja, ustvari mapo `archive` pod `planningHome.changesDir`:
   ```bash
   mkdir -p "<planningHome.changesDir>/archive"
   ```

   Iz trenutnega datuma sestavi ime cilja: `YYYY-MM-DD-<change-name>`

   **Preveri, ali cilj že obstaja:**
   - Če obstaja: javi napako in predlagaj preimenovanje obstoječega arhiva ali uporabo drugega datuma
   - Če ne obstaja: premakni `changeRoot` v mapo arhiva

   ```bash
   mv "<changeRoot>" "<planningHome.changesDir>/archive/YYYY-MM-DD-<name>"
   ```

6. **Prikaži povzetek**

   Pokaži povzetek arhiviranja z:
   - Imenom spremembe
   - Uporabljeno shemo
   - Mestom arhiva
   - Stanje sinhronizacije specifikacij (sinhronizirano / preskočeno / brez delta specifikacij)
   - Opombo o morebitnih opozorilih (nedokončani artefakti/naloge)

**Izhod ob uspehu**

```
## Arhiviranje končano

**Sprememba:** <change-name>
**Shema:** <schema-name>
**Arhivirano v:** pot arhiva iz `planningHome.changesDir`/YYYY-MM-DD-<name>/
**Specifikacije:** ✓ Sinhronizirane z glavnimi specifikacijami (ali »Brez delta specifikacij« ali »Sinhronizacija preskočena«)

Vsi artefakti in vse naloge so dokončani.
```

**Izhod ob uspehu brez delta specifikacij**

```
## Arhiviranje končano

**Sprememba:** <change-name>
**Shema:** <schema-name>
**Arhivirano v:** pot arhiva iz `planningHome.changesDir`/YYYY-MM-DD-<name>/
**Specifikacije:** Brez delta specifikacij

Vsi artefakti in vse naloge so dokončani.
```

**Izhod ob uspehu z opozorili**

```
## Arhiviranje končano (z opozorili)

**Sprememba:** <change-name>
**Shema:** <schema-name>
**Arhivirano v:** pot arhiva iz `planningHome.changesDir`/YYYY-MM-DD-<name>/
**Specifikacije:** Sinhronizacija preskočena (po uporabnikovi izbiri)

**Opozorila:**
- Arhivirano z 2 nedokončanima artefaktoma
- Arhivirano s 3 nedokončanimi nalogami
- Sinhronizacija delta specifikacij je bila preskočena (po uporabnikovi izbiri)

Če to ni bilo namerno, preglej arhiv.
```

**Izhod ob napaki (arhiv obstaja)**

```
## Arhiviranje ni uspelo

**Sprememba:** <change-name>
**Cilj:** pot arhiva iz `planningHome.changesDir`/YYYY-MM-DD-<name>/

Ciljna mapa arhiva že obstaja.

**Možnosti:**
1. Preimenuj obstoječi arhiv
2. Izbriši obstoječi arhiv, če je dvojnik
3. Počakaj do drugega datuma za arhiviranje
```

**Varovala**
- Če sprememba ni navedena, vedno vprašaj za izbiro
- Za preverjanje dokončanosti uporabi graf artefaktov (openspec status --json)
- Opozorila ne blokirajo arhiviranja: obvesti in pridobi potrditev
- Ob premiku v arhiv ohrani .openspec.yaml (premakne se z mapo)
- Jasno povzemi, kaj se je zgodilo
- Če je zahtevana sinhronizacija, z orodjem Skill prikliči `openspec-sync-specs` (s pomočnikom)
- Če delta specifikacije obstajajo, vedno oceni sinhronizacijo in pred vprašanjem pokaži skupni povzetek
