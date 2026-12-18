---
name: openspec-update-change
description: Posodobi spremembo OpenSpec z uskladitvijo obstoječih načrtovalskih artefaktov. Uporabi za spremembo načrta, vključitev novih odločitev ali uskladitev artefaktov; nikoli ne ureja kode.
allowed-tools: Bash(openspec:*)
license: MIT
compatibility: Zahteva ukazno orodje openspec.
metadata:
  author: openspec
  version: "1.0"
  generatedBy: "1.6.0"
---

Posodobi obstoječe načrtovalske artefakte spremembe in ohrani njihovo medsebojno skladnost. Nikoli ne urejaj kode.

**Izbira shrambe:** Če uporabnik navede shrambo (samostojen repozitorij OpenSpec, registriran na tem računalniku) ali delo poteka v njej, za odkrivanje registriranih ID-jev zaženi `openspec store list --json`, nato pri ukazih za branje ali pisanje specifikacij in sprememb (`new change`, `status`, `instructions`, `list`, `show`, `validate`, `archive`, `doctor`, `context`) dodaj `--store <id>`. Drugi ukazi te zastavice ne sprejmejo. Namigi ukazov jo že vsebujejo; ohrani jo tudi pri nadaljnjih ukazih. Brez shrambe ukazi delujejo na najbližjem lokalnem korenu `openspec/`.

**Vhod:** Ime spremembe je neobvezno. Če manjka, preveri, ali ga je mogoče sklepati iz pogovora. Če je nejasno ali dvoumno, MORAŠ uporabnika vprašati med razpoložljivimi spremembami.

**Koraki**

1. **Če ime spremembe ni podano, vprašaj za izbiro**

   Zaženi `openspec list --json` za seznam sprememb po času zadnje spremembe. Nato z orodjem **AskUserQuestion** uporabniku omogoči izbiro spremembe za posodobitev.

   Kot možnosti pokaži 3–4 nazadnje spremenjene spremembe z naslednjimi podatki:
   - Ime spremembe
   - Shema (iz polja `schema`, sicer »spec-driven«)
   - Stanje (npr. »0/5 nalog«, »dokončano«, »brez nalog«)
   - Kako nedavno je bila spremenjena (iz polja `lastModified`)

   Nazadnje spremenjeno označi kot »(Priporočeno)«, saj jo uporabnik verjetno želi posodobiti.

   **POMEMBNO**: Spremembe NE ugibaj in je ne izberi samodejno. Izbiro vedno prepusti uporabniku.

2. **Pridobi artefakte spremembe**
   ```bash
   openspec status --change "<name>" --json
   ```
   Razčleni JSON za razumevanje trenutnega stanja. Odgovor vsebuje:
   - `schemaName`: uporabljena shema delovnega toka (npr. »spec-driven«)
   - `artifacts`: seznam artefaktov s stanjem (»done«, »ready«, »blocked«)
   - `isComplete`: logična vrednost, ali so vsi artefakti dokončani
   - `planningHome`, `changeRoot`, `artifactPaths` in `actionContext`: kontekst poti in obsega. Uporabi jih, namesto da predpostavljaš poti v repozitoriju.

   ID-ji in poti artefaktov izhajajo iz aktivne sheme: NE predpostavljaj jih in ne veji glede na vnaprej določena imena. Sheme po meri morajo delovati nespremenjene.

   Datoteke za urejanje so `artifactPaths.<id>.existingOutputPaths`: konkretne obstoječe datoteke, pri glob artefaktih že razširjene (npr. `specs/**/*.md`). NE piši v `resolvedOutputPath`: pri glob artefaktu je to še vedno vzorec, ne dejanska datoteka.

3. **Razumi zahtevo**
   - Če uporabnik zahteva določeno spremembo (»zasnova zdaj uporablja X«), začni z njo.
   - Če pravi le »posodobi« ali »uskladi«, opravi pregled skladnosti: preberi obstoječe artefakte in preveri protislovja, vrzeli ter podvajanje.

4. **Preberi in uskladi**
   - Preberi artefakte, ki se jih zahteva dotika, in druge obstoječe artefakte spremembe.
   - Uporabi zahtevano spremembo. Nato preveri vsak drugi obstoječi artefakt v OBE smeri: sprememba poznejšega artefakta lahko zahteva spremembo zgodnejšega, ne samo obratno. Vrstni red gradnje je uporaben za branje, ne omejuje pa urejanja.
   - Zabeleži vse, kar je zdaj neskladno, manjka ali si nasprotuje.
   - Spreminjaj le obstoječe datoteke (`existingOutputPaths`). NE ustvarjaj še neobstoječih artefaktov in si ne izmišljaj novih datotek pod glob artefaktom; zabeleži jih in uporabnika za njihovo ustvarjanje usmeri na `/opsx:continue`.
   - Če je sprememba že skladna, to povej in ničesar ne spremeni.

5. **Potrdi in uporabi, po en artefakt naenkrat**
   - Pokaži vsako predlagano spremembo in razlog. Piši šele po uporabnikovi potrditvi.
   - Če uporabnik predlog zavrne, ga ne zapiši; artefakt pusti nespremenjen.
   - Če je potrebna obsežna predelava, najprej pridobi pravila in predlogo artefakta:
     ```bash
     openspec instructions <artifact-id> --change "<name>" --json
     ```

6. **Predlagaj naslednji korak (samo napotek; NIKOLI ga ne izvedi)**
   - Artefakti še manjkajo → predlagaj `/opsx:continue` za njihovo ustvarjanje.
   - Sprememba je že izvedena (naloge označene kot opravljene / že uporabljene) → koda morda ne ustreza več spremenjenemu načrtu; predlagaj `/opsx:apply` za prenos razlike v kodo.
   - Vse je dokončano in izvedeno → predlagaj `/opsx:archive`.

**Izhod**

Po vsakem klicu pokaži:
- Kateri artefakti so bili spremenjeni (in kateri predlogi zavrnjeni)
- Kaj je odloženo na `/opsx:continue` (še neustvarjeni artefakti ali datoteke)
- Stanje spremembe in priporočeni naslednji ukaz

**Varovala**
- Samo načrtovalski artefakti: NIKOLI ne urejaj izvedbene kode. Če načrt zahteva spremembo kode, se ustavi in napoti na `/opsx:apply`.
- Uporabi ID-je in poti artefaktov iz `openspec status`; nikoli ne veji po vnaprej določenih imenih.
- Urejaj samo konkretne datoteke v `existingOutputPaths`; nikoli ne piši v glob `resolvedOutputPath`.
- Ne pomikaj meje ustvarjanja: brez novih artefaktov ali datotek pod glob artefakti; to je naloga `/opsx:continue`.
- Vsako spremembo pred zapisom potrdi z uporabnikom.
- Če zahteva spreminja *namen* spremembe, namesto da ga izpopolni, priporočaj nov začetek z `/opsx:new` (pravilo »posodobi ali začni znova«).
