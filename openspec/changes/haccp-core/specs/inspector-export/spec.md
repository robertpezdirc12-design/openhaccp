## ADDED Requirements

### Requirement: PDF za pregled
Sistem MORA (SHALL) za obdobje največ 366 dni in izbrane predloge ustvariti PDF z: naslovnico (obrat, naslov, vrsta obrata, obdobje, številka izvoza, čas in avtor, rezultat preverjanja verige z zadnjo zgoščeno vrednostjo, legenda), za vsako predlogo tabelo vnosov (datum, čas meritve, naprava, vrednosti, omejitev s pravno podlago, rezultat, oznaki »pozno vneseno« in »popravljeno«, začetnice izvajalca, takojšnji ukrep) skupaj z zamujenimi in preskočenimi zapadlostmi ter dnevi zaprtja, seznamom odstopanj z ukrepom, naknadno kontrolo in zaključkom ter po izbiri pregledom dokazil ekipe, seznamom alergenov in različico koncepta HACCP. Vsaka stran MORA vsebovati številko izvoza in »Stran x od y«. Organ mora imeti možnost vpogleda v dokumente (Uredba (EU) 2017/625, člen 15); oblika ni predpisana.

#### Scenario: Nadzor je pred vrati
- **WHEN** lastnik ustvari PDF za pregled za zadnje 3 mesece
- **THEN** prejme PDF z naslovnico, tabelo za vsako predlogo, odstopanji in rezultatom »Veriga neokrnjena«

#### Scenario: Naknadno vnesene vrednosti so vidne
- **WHEN** sta v obdobju naknadno vnesen in popravljen vnos
- **THEN** PDF oba prikaže z oznakama, pri popravljenem tudi prvotno vrednost in razlog

### Requirement: Identiteta izvoza
Sistem MORA (SHALL) vsakemu PDF za pregled dodeliti zaporedno številko izvoza v letu in zabeležiti `export.inspector_pdf` s številko, obdobjem, predlogami, zadnjo zgoščeno vrednostjo verige in SHA-256 datoteke PDF, da je mogoče predloženi PDF povezati z izvozom.

#### Scenario: Povezava PDF z izvozom
- **WHEN** pregledovalec navede številko izvoza 2026-0007
- **THEN** lastnik v revizijskem dnevniku najde obdobje, avtorja in kontrolno vsoto tega izvoza

### Requirement: Izvoz CSV
Sistem MORA (SHALL) vnose obdobja izvoziti kot CSV (UTF-8 z BOM, podpičje) z zaporedno številko, časom meritve, časom shranitve, oznako »pozno vneseno«, predlogo in različico, napravo, vrednostmi, omejitvami, rezultatom, ukrepom, sklicem na popravek, osebo in zgoščeno vrednostjo ter zabeležiti `export.csv`.

#### Scenario: Za računovodstvo ni potreben, za verigo pa je
- **WHEN** lastnik prenese CSV za oktober
- **THEN** vsaka vrstica vsebuje zaporedno številko in zgoščeno vrednost vnosa

### Requirement: Časovno omejena povezava za pregled
Sistem MORA (SHALL) uporabnikom s pravico pisanja `exports` omogočiti ustvarjanje povezave samo za branje za pregledovalce z nazivom, obdobjem, predlogami, dokazili da/ne in veljavnostjo največ 30 dni. Žeton MORA biti shranjen samo kot zgoščena vrednost in prikazan samo enkrat. Povezava MORA brez prijave pokazati natanko ta izbor in pripadajoči PDF, ničesar več; vsak dostop se MORA zabeležiti kot `inspector_link.used`. Povezave s poteklo veljavnostjo ali preklicane povezave MORAJO odgovoriti s 410.

#### Scenario: Preklic povezave
- **WHEN** lastnik prekliče povezavo in jo pregledovalec nato odpre
- **THEN** pregledovalec vidi »Ta povezava ne velja več«, revizijski dnevnik pa vsebuje `inspector_link.revoked`

#### Scenario: Samo odobreno obdobje
- **WHEN** povezava za oktober prejme zahtevo po vnosih za november
- **THEN** sistem ne vrne novembrskih vnosov
