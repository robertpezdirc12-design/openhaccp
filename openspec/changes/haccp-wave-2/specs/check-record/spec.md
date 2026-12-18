## ADDED Requirements

### Requirement: Kanonična oblika 2
Sistem MORA (SHALL) nove vnose povezati s kanonično obliko 2, ki dodatno vsebuje lokacijo, opombo in način vnosa (spletno, brez povezave z identifikacijo naprave, časom vnosa in odstopanjem ure, senzor z virom in meritvijo), ter obliko shraniti pri vsakem vnosu. Preverjanje verige MORA vsak vnos izračunati z njegovo obliko, tako da vnosi iz `haccp-core` ostanejo nespremenjeno veljavni. Imena še vedno NE SMEJO biti del kanonične oblike.

#### Scenario: Mešana veriga
- **WHEN** ima organizacija 500 vnosov oblike 1 in nato 200 oblike 2 ter nekdo preveri verigo
- **THEN** sistem vrne `ok: true` s 700 vnosi

#### Scenario: Spremenjena opomba
- **WHEN** superuporabnik baze ob izklopljenih sprožilnikih spremeni opombo vnosa oblike 2
- **THEN** preverjanje verige vrne `ok: false` s številko tega vnosa

### Requirement: Oznake načina vnosa
Sistem MORA (SHALL) v evidenci, podrobnostih, CSV, XLSX, PDF vnosa in PDF za pregled poleg »pozno vneseno« in »popravljeno« prikazati oznake »vneseno brez povezave«, »senzor«, »čas naprave odstopa (±n min)« in »zapadlost je bila že opravljena« ter omogočiti filtriranje evidence po njih, lokaciji in območju.

#### Scenario: Samo vnosi brez povezave
- **WHEN** lastnik v evidenci filtrira po »vneseno brez povezave«
- **THEN** seznam pokaže samo vnose iz čakalne vrste naprave, vsakega s časom meritve in shranitve

### Requirement: Temperaturni potek po napravi
Sistem MORA (SHALL) v evidenci za napravo in obdobje do 92 dni pokazati temperaturni potek: veljavne meritve vnosov (najnovejši v verigi popravkov), vrednosti senzorja, če obstajajo, območje omejitve kot pas, označena odstopanja in vidne vrzeli (zamujeno, dan zaprtja). Potek MORA biti berljiv tudi kot tabela, stanje nikoli samo z barvo.

#### Scenario: Mesečni potek zamrzovalnika
- **WHEN** vodja kuhinje za »Zamrzovalnik 1« odpre november
- **THEN** potek pokaže dnevne vrednosti, pas do −18 °C, eno odstopanje kot označeno točko z besedilom in dva dneva zaprtja kot vrzel
