# persons Specification

## Purpose
Osebe organizacije kot generične osebe, na katere se nanašajo podatki: fizične osebe in organizacije s stiki, naslovom, opombami in lastnimi polji, aktivne ali arhivirane, s seznamom, iskanjem, shranjenimi pogledi in množičnimi dejanji. Izdelek lahko zapis razširi ali z njim poveže področne podatke.

## Requirements
### Requirement: Zapisi oseb
Sistem MORA (SHALL) voditi fizične osebe (ime in priimek) ali organizacije (ime podjetja) z e-pošto, telefonom, naslovom, datumom rojstva in opombami; ustvarjanje in spremembe MORAJO biti v revizijskem dnevniku, spremembe pa neposredno izvedljive v pogledu osebe.

#### Scenario: Ustvarjanje osebe
- **WHEN** uporabnik s pravico pisanja ustvari »Novo osebo« z imenom in priimkom
- **THEN** je oseba na seznamu, njen zapis se odpre in revizijski dnevnik vsebuje `person.created`

### Requirement: Arhiviranje namesto brisanja
Sistem MORA (SHALL) omogočiti arhiviranje in obnovitev oseb; arhivirane osebe MORAJO manjkati na privzetem seznamu, ne smejo prejemati e-pošte in jih ni mogoče urejati do obnovitve.

#### Scenario: Arhivirana oseba
- **WHEN** se oseba arhivira
- **THEN** je ni na seznamu »Aktivno« in se pojavi pod »Arhiv«

### Requirement: Seznam z iskanjem
Sistem MORA (SHALL) omogočiti filtriranje oseb po stanju (aktivno, arhiv, vse) in iskanje po imenu, kraju in e-poštnem naslovu; e-poštni naslov, omejen za uporabnika, NE SME biti dosegljiv z iskanjem.

#### Scenario: Iskanje brez pravice do e-pošte
- **WHEN** uporabnik z omejenim dostopom do e-pošte išče del e-poštnega naslova
- **THEN** iskanje na tej podlagi ne najde osebe

### Requirement: Uporabniško določena polja
Sistem MORA (SHALL) skrbnikom omogočiti določanje polj oseb vrste besedilo, večvrstično besedilo, število, datum, da/ne, izbira ali večkratna izbira, z oznako, obveznostjo, možnostmi in oznako »občutljivo«; uporabna MORAJO biti kot nadomestne spremenljivke e-pošte. Ko obstajajo vrednosti, vrste ni mogoče spremeniti; arhiviranje polje skrije in ohrani vrednosti.

#### Scenario: Zaklenjena vrsta
- **WHEN** skrbnik spremeni vrsto polja z vrednostmi
- **THEN** sistem to zavrne in predlaga arhiviranje ter ustvarjanje novega polja

#### Scenario: Nadomestna spremenljivka
- **WHEN** e-pošta uporablja `{{custom.groesse}}`
- **THEN** se vstavi vrednost posameznega prejemnika, če polje ni občutljivo

### Requirement: Pogledi shranijo samo parametre seznama
Sistem MORA (SHALL) shranjeni pogled zapisati kot parametre seznama in vsako zahtevo ovrednotiti po dovoljenjih uporabnika, tako da skupni pogled vsakemu pokaže samo dovoljene podatke.

#### Scenario: Skupni pogled
- **WHEN** uporabnik s pravico branja odpre skupni pogled
- **THEN** seznam vsebuje samo polja, ki jih sme videti

### Requirement: Množična dejanja
Sistem MORA (SHALL) za izbrane osebe ponuditi e-pošto in pismo kot PDF.

#### Scenario: Pismo dvema osebama
- **WHEN** uporabnik izbere dve osebi in možnost »Pismo za 2«
- **THEN** prejme PDF z obema pismoma, razvrščenima po poštni številki
