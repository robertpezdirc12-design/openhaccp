# documents Specification

## Purpose
Vsebinsko naslovljena datotečna shramba, ki jo vsi moduli uporabljajo za nalaganje in ustvarjene datoteke, ter dokumentna shramba z mapami in različicami. Datoteke osebe so zaščitene z dovoljenji za to osebo.

## Requirements
### Requirement: Vsebinsko naslovljena shramba datotek
Sistem MORA (SHALL) vsako datoteko shraniti pod njenim SHA-256 z velikostjo, vrsto MIME, izvornim imenom, lastnikom, razredom hrambe in oznako prepovedi brisanja; enake bajte na lokalnem nosilcu shrani samo enkrat.

#### Scenario: Odprava podvojenih bajtov
- **WHEN** se isti PDF naloži dvakrat
- **THEN** se bajti shranijo enkrat in oba vnosa kažeta na isto zgoščeno vrednost

### Requirement: Razredi hrambe in prepoved brisanja datotek
Sistem MORA (SHALL) vsaki datoteki dodeliti razred hrambe (`document`, `voucher` za 8 let, `temporary` za izvoze), začasne datoteke izbrisati po 7 dneh in NIKOLI NE SME izbrisati datoteke s prepovedjo brisanja ali znotraj roka hrambe.

#### Scenario: Potek začasnega izvoza
- **WHEN** je datoteka izvoza stara 8 dni
- **THEN** je izbrisana in povezava za prenos odgovori »poteklo«

#### Scenario: Dokazilo se ohrani
- **WHEN** je zahtevano brisanje dokazila v njegovem 8-letnem roku hrambe
- **THEN** sistem zahtevo zavrne

### Requirement: Brisanje po potrditvi transakcije
Sistem MORA (SHALL) bajte datoteke iz shrambe odstraniti šele po potrditvi transakcije baze, ki je odstranila zadnji sklic.

#### Scenario: Razveljavljeno brisanje
- **WHEN** transakcija anonimizacije ne uspe in se razveljavi
- **THEN** so vse datoteke, na katere se je nanašala, še vedno berljive

### Requirement: Mape
Sistem MORA (SHALL) ponuditi drevo map za skupne dokumente; branje in pisanje MORATA biti uveljavljena prek dovoljenja modula »Dokumenti«.

#### Scenario: Brez pravice branja
- **WHEN** uporabnik brez pravice do dokumentov zahteva seznam map
- **THEN** API vrne 403

### Requirement: Različice datotek
Sistem MORA (SHALL) ob zamenjavi datoteke v mapi ohraniti prejšnje različice in pooblaščenim uporabnikom omogočiti njihov seznam in prenos.

#### Scenario: Prejšnja različica
- **WHEN** je PDF zamenjan z novo različico
- **THEN** je prejšnja različica na seznamu različic še vedno na voljo za prenos

### Requirement: Datoteke pri zapisu osebe
Sistem MORA (SHALL) datoteke, povezane z osebo (npr. podpisani obrazec), zaščititi z dovoljenji za osebe, tako da jih lahko navedejo ali prenesejo samo uporabniki s pravico branja oseb.

#### Scenario: Brez pravice do oseb
- **WHEN** uporabnik brez pravice branja oseb zahteva seznam datotek osebe
- **THEN** je zahteva zavrnjena

### Requirement: Nalaganje kot surovi bajti
Sistem MORA (SHALL) nalaganje kot `application/octet-stream` do največ 20 MB sprejemati samo na datotečnih poteh, z mestom shranjevanja in razredom hrambe v parametrih poizvedbe ter imenom datoteke v glavi `X-File-Name` (odstotno kodirani UTF-8), tako da imena niso v URL-jih zahtev.

#### Scenario: Zavrnitev nalaganja drugje
- **WHEN** odjemalec pošlje `application/octet-stream` na pot oseb
- **THEN** je zahteva zavrnjena s 415

#### Scenario: Ime v glavi
- **WHEN** se datoteka »Attest Müller.pdf« naloži z imenom v `X-File-Name`
- **THEN** se shrani pod tem imenom in URL ne vsebuje imena
