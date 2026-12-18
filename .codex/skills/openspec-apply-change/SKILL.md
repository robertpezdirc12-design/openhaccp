---
name: openspec-apply-change
description: Izvedi naloge spremembe OpenSpec, začni ali nadaljuj izvedbo in obdelaj preostale naloge.
allowed-tools: Bash(openspec:*)
license: MIT
compatibility: Zahteva ukazno orodje openspec.
metadata:
  author: openspec
  version: "1.0"
  generatedBy: "1.6.0"
---

Izvedi naloge spremembe OpenSpec.

**Izbira shrambe:** Če uporabnik navede shrambo (samostojen repozitorij OpenSpec, registriran na tem računalniku) ali delo poteka v njej, za odkrivanje registriranih ID-jev zaženi `openspec store list --json`, nato pri ukazih za branje ali pisanje specifikacij in sprememb (`new change`, `status`, `instructions`, `list`, `show`, `validate`, `archive`, `doctor`, `context`) dodaj `--store <id>`. Drugi ukazi zastavice ne sprejmejo. Namigi ukazov jo že vsebujejo; ohrani jo pri nadaljnjih ukazih. Brez shrambe ukazi delujejo na najbližjem lokalnem korenu `openspec/`.

**Vhod**: Ime spremembe je neobvezno. Če manjka, preveri, ali ga je mogoče sklepati iz pogovora. Če je nejasno ali dvoumno, MORAŠ uporabnika vprašati med razpoložljivimi spremembami.

**Koraki**

1. **Izberi spremembo**

   Če je ime podano, ga uporabi. Sicer:
   - Sklepaj iz konteksta pogovora, če je uporabnik omenil spremembo
   - Samodejno izberi, če obstaja le ena aktivna sprememba
   - Če je izbira dvoumna, zaženi `openspec list --json` in z orodjem **AskUserQuestion** omogoči uporabniku izbiro

   Vedno napovej: »Uporabljam spremembo: <name>« in kako izbiro spremeniti (npr. `/opsx:apply <other>`).

2. **Preveri stanje za razumevanje sheme**
   ```bash
   openspec status --change "<name>" --json
   ```
   Razčleni JSON in ugotovi:
   - `schemaName`: uporabljeni delovni tok (npr. »spec-driven«)
   - `planningHome`, `changeRoot` in `actionContext`: obseg načrtovanja in omejitve urejanja
   - Kateri artefakt vsebuje naloge (običajno »tasks« pri spec-driven, pri drugih preveri stanje)

3. **Pridobi navodila za izvedbo**

   ```bash
   openspec instructions apply --change "<name>" --json
   ```

   Vrne se:
   - `contextFiles`: ID artefakta -> seznam konkretnih poti datotek (odvisno od sheme: lahko proposal/specs/design/tasks ali spec/tests/implementation/docs)
   - Napredek (skupaj, dokončano, preostalo)
   - Seznam nalog s stanjem
   - Dinamično navodilo glede na trenutno stanje

   **Obravnavaj stanja:**
   - Če je `state: "blocked"` (manjkajoči artefakti): pokaži sporočilo in predlagaj openspec-continue-change
   - Če je `state: "all_done"`: čestitaj in predlagaj arhiviranje
   - Sicer nadaljuj z izvedbo

4. **Preberi kontekstne datoteke**

   Preberi vse poti datotek pod `contextFiles` iz izhoda navodil za izvedbo.
   Datoteke so odvisne od uporabljene sheme:
   - **spec-driven**: predlog, specifikacije, zasnova, naloge
   - Druge sheme: sledi `contextFiles` iz izhoda CLI

5. **Pokaži trenutni napredek**

   Prikaži:
   - Uporabljeno shemo
   - Napredek: »N/M nalog dokončanih«
   - Pregled preostalih nalog
   - Dinamično navodilo iz CLI

6. **Izvajaj naloge (ponavljaj do konca ali blokade)**

   Za vsako čakajočo nalogo:
   - Pokaži, katero nalogo obravnavaš
   - Izvedi potrebne spremembe kode
   - Spremembe naj bodo minimalne in osredotočene
   - Nalogo v datoteki nalog označi kot dokončano: `- [ ]` → `- [x]`
   - Nadaljuj z naslednjo nalogo

   **Prekini, če:**
   - Naloga ni jasna → vprašaj za pojasnilo
   - Izvedba razkrije težavo v zasnovi → predlagaj posodobitev artefaktov
   - Naletiš na napako ali oviro → poročaj in počakaj na usmeritev
   - Uporabnik prekine

7. **Ob zaključku ali prekinitvi pokaži stanje**

   Prikaži:
   - Naloge, dokončane v tej seji
   - Skupni napredek: »N/M nalog dokončanih«
   - Če je vse dokončano: predlagaj arhiviranje
   - Če je prekinjeno: pojasni razlog in počakaj na usmeritev

**Izhod med izvedbo**

```
## Izvajanje: <change-name> (shema: <schema-name>)

Delo na nalogi 3/7: <opis naloge>
[...izvedba poteka...]
✓ Naloga dokončana

Delo na nalogi 4/7: <opis naloge>
[...izvedba poteka...]
✓ Naloga dokončana
```

**Izhod ob zaključku**

```
## Izvedba končana

**Sprememba:** <change-name>
**Shema:** <schema-name>
**Napredek:** 7/7 nalog dokončanih ✓

### Dokončano v tej seji
- [x] Naloga 1
- [x] Naloga 2
...

Vse naloge so dokončane! Sprememba je pripravljena za arhiviranje.
```

**Izhod ob prekinitvi (težava)**

```
## Izvedba prekinjena

**Sprememba:** <change-name>
**Shema:** <schema-name>
**Napredek:** 4/7 nalog dokončanih

### Zaznana težava
<opis težave>

**Možnosti:**
1. <možnost 1>
2. <možnost 2>
3. Drug pristop

Kako želiš nadaljevati?
```

**Varovala**
- Nadaljuj z nalogami do konca ali blokade
- Pred začetkom vedno preberi kontekstne datoteke (iz izhoda navodil za izvedbo)
- Če je naloga dvoumna, pred izvedbo prekini in vprašaj
- Če izvedba razkrije težave, prekini in predlagaj posodobitve artefaktov
- Spremembe kode naj bodo minimalne in omejene na posamezno nalogo
- Potrditveno polje posodobi takoj po dokončanju vsake naloge
- Ob napakah, ovirah ali nejasnih zahtevah prekini; ne ugibaj
- Uporabi `contextFiles` iz izhoda CLI, ne predpostavljaj imen datotek

**Povezava s prilagodljivim delovnim tokom**

Ta veščina podpira model »dejanj na spremembi«:

- **Mogoče jo je priklicati kadar koli**: pred dokončanjem vseh artefaktov (če naloge obstajajo), po delni izvedbi, vmes med drugimi dejanji
- **Omogoča posodobitve artefaktov**: če izvedba razkrije težave v zasnovi, predlagaj posodobitev artefaktov; delo ni vezano na faze
