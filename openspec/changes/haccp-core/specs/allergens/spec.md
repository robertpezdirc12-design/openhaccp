## ADDED Requirements

### Requirement: Alergeni po jedi
Sistem MORA (SHALL) voditi jedi z imenom in kategorijo ter za vsako od 14 skupin iz Priloge II Uredbe (EU) št. 1169/2011 (žita z glutenom, raki, jajca, ribe, arašidi, soja, mleko, oreški, zelena, gorčica, sezam, žveplov dioksid in sulfiti, volčji bob, mehkužci) evidentirati »vsebuje da/ne« in pri »da« sestavino, iz katere izvira alergen; različico brez podatkov za vseh 14 skupin MORA zavrniti. Podlaga je pisna ali elektronska dokumentacija za nepredpakirana živila (LMIDV § 4).

#### Scenario: Ustvarjanje jedi
- **WHEN** vodja kuhinje ustvari »Käsespätzle« z glutenom (pšenična moka), jajci (celo jajce) in mlekom (planinski sir), drugih 11 skupin pa označi z ne
- **THEN** je jed s tremi alergeni in njihovimi viri v seznamu alergenov

#### Scenario: Nepopolno
- **WHEN** nekdo shrani različico, pri kateri sezam ni označen niti z da niti z ne
- **THEN** sistem zahtevo zavrne in navede sezam

### Requirement: Različice ob spremembi
Sistem MORA (SHALL) vsako spremembo podatkov o alergenih jedi shraniti kot novo nespremenljivo različico z »velja od« in odgovorno osebo ter zabeležiti `dish.version_created`; prejšnje različice MORAJO ostati dostopne. Arhivirane jedi se ne prikažejo več v seznamu alergenov.

#### Scenario: Spremenjen recept
- **WHEN** preliv solate od 1. 3. vsebuje gorčico in vodja kuhinje ustvari novo različico
- **THEN** seznam alergenov pokaže gorčico, različica pred 1. 3. pa je dostopna s svojim obdobjem

### Requirement: Seznam alergenov kot PDF
Sistem MORA (SHALL) ustvariti PDF z naslovnico (obrat, stanje, obvestilo o ustnih informacijah, če je nastavljeno), preglednico vseh aktivnih jedi s 14 skupinami in stranjo virov za vsako jed. Vloge s pravico branja `allergens`, tudi postaja, MORAJO seznam videti na zaslonu, da lahko takoj obvestijo goste. Aditivi ne sodijo zraven.

#### Scenario: Gost vpraša po sezamu
- **WHEN** strežno osebje na tablici postaje odpre seznam alergenov
- **THEN** vidi vse jedi s sezamom in sestavino, iz katere izvira
