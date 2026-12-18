# roles-and-audit Specification

## Purpose
Računi, vloge z dovoljenji po modulih in omejitvami polj, vgrajene vloge, povabila in revizijski dnevnik, v katerega je mogoče samo dodajati.

## Requirements
### Requirement: Dovoljenja modulov in vgrajene vloge
Sistem MORA (SHALL) za vsak modul dodeliti `none`, `read` ali `write` (osebe, komunikacija, dokumenti, nastavitve, revizija, izvozi, API) in vključevati vgrajene vloge skrbnik, sodelavec in bralec, ki jih ni mogoče urejati, temveč samo kopirati; število mest ni omejeno.

#### Scenario: Nespremenljiva vgrajena vloga
- **WHEN** skrbnik ureja vgrajeno vlogo sodelavca
- **THEN** sistem zahtevo zavrne in ponudi kopiranje v lastno vlogo

### Requirement: Omejitve na ravni polj
Sistem MORA (SHALL) po vlogah omejiti opombe, datum rojstva, e-pošto, telefon in občutljiva lastna polja; omejena polja MORAJO manjkati v vmesniku, odgovorih API, izvozih, e-poštnih spremenljivkah, rezultatih iskanja in revizijskih razlikah.

#### Scenario: Bralec ne vidi opomb
- **WHEN** uporabnik z vlogo bralca odpre osebo
- **THEN** v vmesniku in odgovoru API manjkajo opombe in datum rojstva

### Requirement: Pogled za preverjanje dovoljenj
Sistem MORA (SHALL) za izbrani račun prikazati dejanske pravice po modulih in omejena polja, izračunana z istimi funkcijami pravil, ki uveljavljajo dostop.

#### Scenario: Dejanske pravice
- **WHEN** skrbnik preveri račun z vlogo bralca
- **THEN** pogled navede branje oseb in dokumentov ter omejena polja opomb in datuma rojstva

### Requirement: Strojno berljive zavrnitve avtorizacije
Sistem MORA (SHALL) na vsako zavrnitev avtorizacije API odgovoriti z dokumentom o napaki po RFC 9457, ki navede manjkajoče dovoljenje.

#### Scenario: Zavrnjen dostop za pisanje
- **WHEN** uporabnik s pravico samo za branje pošlje zapisovalno zahtevo
- **THEN** je odgovor 403 z dokumentom o napaki, ki navede manjkajoče dovoljenje

### Requirement: Opravila uporabljajo trenutne pravice
Sistem MORA (SHALL) opravila, ki jih zažene uporabnik, izvajati v njegovem imenu, pred izvajanjem znova naložiti njegove pravice in opravilo ustaviti, če je račun onemogočen ali vloga odvzeta.

#### Scenario: Račun onemogočen med opravilom
- **WHEN** je račun onemogočen, medtem ko opravilo še čaka
- **THEN** se opravilo ne izvede in navede razlog

### Requirement: Revizijski dogodki
Sistem MORA (SHALL) v revizijski dnevnik zapisovati ustvarjanja, spremembe in dogodke, podobne brisanju, z vrednostmi polj pred spremembo in po njej (prikritimi za uporabnike brez dovoljenja), prijave in neuspele prijave, izvoze, spremembe dovoljenj in poslano e-pošto; vsak zapis vsebuje akterja (uporabnik, ključ API ali sistem), čas in entiteto.

#### Scenario: Prikrita razlika
- **WHEN** uporabnik brez pravice do opomb bere revizijski vnos spremembe opombe
- **THEN** sta prejšnja in nova vrednost prikriti

#### Scenario: Zapis prek ključa je pripisan ključu
- **WHEN** ključ API spremeni osebo
- **THEN** revizijski dogodek navede ključ

### Requirement: Revizijski dnevnik samo za dodajanje
Sistem MORA (SHALL) revizijske vrstice za vse vloge, tudi skrbniške, ohraniti samo za dodajanje; samo anonimizacija SME odstraniti osebne vrednosti iz obstoječih vrstic.

#### Scenario: Skrbnik ne more urejati revizijskih vrstic
- **WHEN** kateri koli uporabnik ali aplikacijska vloga poskuša spremeniti ali izbrisati revizijsko vrstico
- **THEN** baza zahtevo zavrne

### Requirement: Iskanje po revizijskem dnevniku
Sistem MORA (SHALL) pooblaščenim uporabnikom omogočiti filtriranje revizijskega dnevnika po entiteti in dejanju ter branje nazaj po straneh; vnosi posameznega zapisa MORAJO biti dostopni kot časovnica.

#### Scenario: Filtriranje po entiteti
- **WHEN** skrbnik filtrira revizijski dnevnik po osebi
- **THEN** so prikazani le dogodki te osebe, najnovejši najprej

### Requirement: Povabila z enkratno povezavo
Sistem MORA (SHALL) ustvariti nove uporabnike brez gesla in izdati enkratni povabilni žeton, veljaven 7 dni, shranjen samo kot zgoščena vrednost; sprejem nastavi geslo in prijavi uporabnika; uporabljen ali potekel žeton MORA biti zavrnjen. Skrbnik lahko izda novo povezavo, ki razveljavi staro.

#### Scenario: Povezava uporabljena dvakrat
- **WHEN** se povabilna povezava uporabi drugič
- **THEN** jo sistem zavrne in geslo ostane nespremenjeno

### Requirement: Ostane vsaj en skrbnik
Sistem MORA (SHALL) zavrniti vsako spremembo, ki bi organizacijo pustila brez aktivnega uporabnika z vgrajeno vlogo skrbnika, in MORA uporabniku preprečiti onemogočenje lastnega računa.

#### Scenario: Znižanje vloge zadnjega skrbnika
- **WHEN** edini skrbnik svojo vlogo spremeni v sodelavca
- **THEN** je zahteva zavrnjena z dokumentom o napaki in nič se ne spremeni

### Requirement: Preimenovanje in brisanje lastnih vlog
Sistem MORA (SHALL) skrbnikom omogočiti preimenovanje in brisanje lastnih vlog, dokler niso dodeljene računu ali aktivnemu ključu API; vgrajenih vlog NE SME (SHALL NOT) preimenovati ali izbrisati. Kopija MORA (SHALL) dobiti enolično ime brez ponavljajočih se dodatkov za kopiranje.

#### Scenario: Preimenovanje lastne vloge
- **WHEN** skrbnik preimenuje lastno vlogo
- **THEN** ohrani pravice in skrita polja, revizijski dnevnik pa vsebuje staro in novo ime

#### Scenario: Brisanje dodeljene vloge
- **WHEN** skrbnik želi izbrisati lastno vlogo, ki je še dodeljena računu
- **THEN** sistem zahtevo zavrne in navede razlog

#### Scenario: Kopija kopije
- **WHEN** skrbnik kopira »Pisarna (kopija)«, ko taka vloga že obstaja
- **THEN** se nova vloga imenuje »Pisarna (kopija 2)«
