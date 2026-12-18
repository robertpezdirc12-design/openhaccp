---
name: openspec-sync-specs
description: Sinhroniziraj delta specifikacije spremembe z glavnimi specifikacijami, ne da bi spremembo arhiviral.
allowed-tools: Bash(openspec:*)
license: MIT
compatibility: Zahteva ukazno orodje openspec.
metadata:
  author: openspec
  version: "1.0"
  generatedBy: "1.6.0"
---

Sinhroniziraj delta specifikacije spremembe z glavnimi specifikacijami.

To je postopek, ki ga **vodi pomočnik**: prebereš delta specifikacije in neposredno urediš glavne specifikacije, da uporabiš spremembe. To omogoča premišljeno združevanje (npr. dodajanje scenarija brez kopiranja celotne zahteve).

**Izbira shrambe:** Če uporabnik navede shrambo (samostojen repozitorij OpenSpec, registriran na tem računalniku) ali delo poteka v njej, za odkrivanje registriranih ID-jev zaženi `openspec store list --json`, nato pri ukazih za branje ali pisanje specifikacij in sprememb (`new change`, `status`, `instructions`, `list`, `show`, `validate`, `archive`, `doctor`, `context`) dodaj `--store <id>`. Drugi ukazi zastavice ne sprejmejo. Namigi ukazov jo že vsebujejo; ohrani jo pri nadaljnjih ukazih. Brez shrambe ukazi delujejo na najbližjem lokalnem korenu `openspec/`.

**Vhod**: Ime spremembe je neobvezno. Če manjka, preveri, ali ga je mogoče sklepati iz pogovora. Če je nejasno ali dvoumno, MORAŠ uporabnika vprašati med razpoložljivimi spremembami.

**Koraki**

1. **Če ime spremembe ni podano, vprašaj za izbiro**

   Zaženi `openspec list --json` za seznam razpoložljivih sprememb. Uporabniku omogoči izbiro z orodjem **AskUserQuestion**.

   Pokaži spremembe z delta specifikacijami (v mapi `specs/`).

   **POMEMBNO**: Spremembe NE ugibaj in je ne izberi samodejno. Izbiro vedno prepusti uporabniku.

2. **Določi kontekst spremembe**

   Zaženi:
   ```bash
   openspec status --change "<name>" --json
   ```

3. **Poišči delta specifikacije**

   Kot seznam datotek delta specifikacij uporabi `artifactPaths.specs.existingOutputPaths` iz JSON stanja.

   Vsaka datoteka delta specifikacije vsebuje razdelke, kot so:
   - `## ADDED Requirements` – nove zahteve za dodajanje
   - `## MODIFIED Requirements` – spremembe obstoječih zahtev
   - `## REMOVED Requirements` – zahteve za odstranitev
   - `## RENAMED Requirements` – zahteve za preimenovanje (oblika FROM:/TO:)

   Če delta specifikacij ni, obvesti uporabnika in se ustavi.

4. **Za vsako delta specifikacijo uporabi spremembe v glavni specifikaciji**

   Za vsako pot delta specifikacije zmožnosti v repozitoriju, ki jo vrne CLI:

   a. **Preberi delta specifikacijo** in razumi načrtovane spremembe

   b. **Preberi glavno specifikacijo** na `openspec/specs/<capability>/spec.md` (morda še ne obstaja)

   c. **Premišljeno uporabi spremembe**:

      **ADDED Requirements:**
      - Če zahteve v glavni specifikaciji ni → jo dodaj
      - Če zahteva že obstaja → jo posodobi, da se ujema (obravnavaj kot implicitni MODIFIED)

      **MODIFIED Requirements:**
      - Poišči zahtevo v glavni specifikaciji
      - Uporabi spremembe, ki lahko vključujejo:
        - Dodajanje novih scenarijev (obstoječih ni treba kopirati)
        - Spreminjanje obstoječih scenarijev
        - Spreminjanje opisa zahteve
      - Ohrani scenarije in vsebino, ki jih delta ne omenja

      **REMOVED Requirements:**
      - Iz glavne specifikacije odstrani celoten blok zahteve

      **RENAMED Requirements:**
      - Poišči zahtevo FROM in jo preimenuj v TO

   d. **Ustvari novo glavno specifikacijo**, če zmožnost še ne obstaja:
      - Ustvari `openspec/specs/<capability>/spec.md`
      - Dodaj razdelek Purpose (lahko je kratek, označen kot TBD)
      - Dodaj razdelek Requirements z zahtevami ADDED

5. **Pokaži povzetek**

   Po uporabi vseh sprememb povzemi:
   - Katere zmožnosti so bile posodobljene
   - Katere spremembe so bile izvedene (dodane, spremenjene, odstranjene, preimenovane zahteve)

**Referenca oblike delta specifikacije**

```markdown
## ADDED Requirements

### Requirement: Nova funkcija
Sistem MORA (SHALL) narediti nekaj novega.

#### Scenario: Osnovni primer
- **WHEN** uporabnik naredi X
- **THEN** sistem naredi Y

## MODIFIED Requirements

### Requirement: Obstoječa funkcija
#### Scenario: Nov scenarij za dodajanje
- **WHEN** uporabnik naredi A
- **THEN** sistem naredi B

## REMOVED Requirements

### Requirement: Opuščena funkcija

## RENAMED Requirements

- FROM: `### Requirement: Staro ime`
- TO: `### Requirement: Novo ime`
```

**Ključno načelo: premišljeno združevanje**

Za razliko od programskega združevanja lahko uporabiš **delne posodobitve**:
- Za dodajanje scenarija pod MODIFIED vključi samo ta scenarij; obstoječih ne kopiraj
- Delta predstavlja *namen*, ne popolne zamenjave
- Po presoji smiselno združi spremembe

**Izhod ob uspehu**

```
## Specifikacije sinhronizirane: <change-name>

Posodobljene glavne specifikacije:

**<capability-1>**:
- Dodana zahteva: »Nova funkcija«
- Spremenjena zahteva: »Obstoječa funkcija« (dodan 1 scenarij)

**<capability-2>**:
- Ustvarjena nova datoteka specifikacije
- Dodana zahteva: »Druga funkcija«

Glavne specifikacije so posodobljene. Sprememba ostane aktivna; arhiviraj jo po končani izvedbi.
```

**Varovala**
- Pred spreminjanjem preberi delta in glavno specifikacijo
- Ohrani obstoječo vsebino, ki je delta ne omenja
- Če kaj ni jasno, vprašaj za pojasnilo
- Sproti pokaži, kaj spreminjaš
- Postopek naj bo idempotenten: dvakratni zagon naj da enak rezultat
