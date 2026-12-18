## ADDED Requirements

### Requirement: Ogled obrata
Sistem MORA (SHALL) dovoliti predloge kategorije ogled z oznako »Seznam pomanjkljivosti« in vsaki organizaciji priložiti predlogo »Ogled obrata« (mesečno, razdelki in približno 25 točk da/ne o stavbi, čistoči, higieni osebja, shranjevanju, označevanju, odpadkih in škodljivcih po Prilogi II Uredbe (ES) št. 852/2004). Pri ogledu MORA vsaka neizpolnjena točka ustvariti pomanjkljivost; vnos se MORA shraniti kot odstopanje z ukrepom »Preneseno na seznam pomanjkljivosti«, brez zahteve po takojšnjem ukrepu in brez ustvarjanja zapisa odstopanja.

#### Scenario: Ogled s tremi pomanjkljivostmi
- **WHEN** vodja kuhinje shrani ogled s tremi odgovori »Ne«
- **THEN** obstajajo vnos v evidenci in tri odprte pomanjkljivosti z rokom 7 dni, ne pa odstopanje

### Requirement: Seznam pomanjkljivosti
Sistem MORA (SHALL) pod Odstopanja pokazati seznam pomanjkljivosti (odprte najprej, zamujene označene), pri vsaki naslov, lokacijo, območje, ogled, odgovorno osebo (prosto besedilo), rok in opombo, ki jih je s pravico pisanja `deviations` mogoče spremeniti (`finding.updated`, If-Match), ter omogočiti zaključek z opombo od 3 do 1000 znakov (`finding.closed`). Zaposleni SMEJO pomanjkljivosti videti, ne pa spreminjati.

#### Scenario: Odpravljena pomanjkljivost
- **WHEN** vodja kuhinje pri pomanjkljivosti »Poškodovana fuga za štedilnikom« vnese »Fuga obnovljena 10. 12.« in jo zaključi
- **THEN** je pomanjkljivost zaključena s časom in računom ter tako prikazana v PDF za pregled

#### Scenario: Zaposlena zaključi pomanjkljivost
- **WHEN** zaposleni poskusi zaključiti pomanjkljivost
- **THEN** API odgovori s 403 in navede `deviations:write`

### Requirement: Pomanjkljivosti v številih in poročilu
Sistem MORA (SHALL) zamujene pomanjkljivosti prišteti številu pri navigacijskem vnosu Odstopanja in v PDF za pregled prikazati razdelek s pomanjkljivostmi, nastalimi, zaključenimi in ob koncu obdobja odprtimi v izbranem obdobju.

#### Scenario: Zamujena pomanjkljivost
- **WHEN** sta odprta eno odstopanje in ena zamujena pomanjkljivost
- **THEN** vnos Odstopanja pokaže število 2
