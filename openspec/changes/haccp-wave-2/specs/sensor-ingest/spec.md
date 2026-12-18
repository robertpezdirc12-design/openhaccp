## ADDED Requirements

### Requirement: Merilni viri z lastnim žetonom
Sistem MORA (SHALL) uporabnikom s pravico pisanja `plan` omogočiti ustvarjanje merilnih virov z imenom, napravo, predlogo in temperaturnim poljem, zakasnitvijo alarma (5 do 240 minut, privzeto 30) in časom izpada (15 do 1440 minut, privzeto 60). Žeton se MORA ob ustvarjanju in obnovitvi prikazati natanko enkrat in shraniti samo kot zgoščena vrednost SHA-256; obnovitev ali arhiviranje MORA stari žeton takoj razveljaviti. Predloga z dodatnimi obveznimi polji ali polje, ki ni temperaturno, se MORA zavrniti z `template-not-sensor-ready`.

#### Scenario: Ustvarjanje vira
- **WHEN** lastnik za »Hladilnico« ustvari vir s predlogo temperature hlajenja
- **THEN** sistem enkrat pokaže žeton, seznam pa pozneje samo njegovo predpono

#### Scenario: Obnovljen žeton
- **WHEN** lastnik obnovi žeton in prehod še vedno pošilja starega
- **THEN** sprejemni vmesnik odgovori s 401 `invalid-token`

### Requirement: Sprejem meritev
Sistem MORA (SHALL) na `POST /api/v1/ingest/readings` z `Authorization: Bearer <Token>` sprejeti 1 do 500 meritev `{ at, value }` v °C, odgovoriti z 202 in številom sprejetih, podvojenih in zavrnjenih vrednosti, meritev z enakim časom istega vira šteti kot dvojnik, posamično zavrniti čase meritev več kot 5 minut v prihodnosti (`at-in-future`) ali starejše od 7 dni (`at-too-old`) in vrednosti zunaj −50 do 300 (`value-out-of-range`) ter sprejeti največ 120 zahtev na minuto za posamezni žeton. Meritve se MORAJO shranjevati samo z dodajanjem.

#### Scenario: Prehod znova pošlje medpomnilnik
- **WHEN** prehod po izpadu omrežja dvakrat pošlje istih 40 vrednosti
- **THEN** drugi klic odgovori s 40 podvojenimi vrednostmi in obstaja 40 meritev

#### Scenario: Časovni žig v prihodnosti
- **WHEN** prispe vrednost s časom meritve 20 minut v prihodnosti
- **THEN** je samo ta vrednost zavrnjena z `at-in-future`, druge pa so sprejete

### Requirement: Izpolnitev zapadlosti s senzorjem
Sistem MORA (SHALL) odprto načrtovano zapadlost predloge in naprave vira izpolniti s prvo meritvijo v časovnem oknu, če je znotraj omejitve: kot vnos brez izvajalca, z načinom vnosa »senzor«, imenom vira kot računom vnosa, časom meritve senzorja in verigo zgoščenih vrednosti. Vrednost zunaj omejitve NE SME ustvariti vnosa ali odstopanja; zapadlost ostane odprta za osebo. Za senzorske vnose nespremenjeno velja pravilo »pozno vneseno«.

#### Scenario: Jutranja meritev s senzorjem
- **WHEN** senzor v hladilnici ob 07:05 pošlje 4,1 °C in je meritev »do 09:00« odprta
- **THEN** je zapadlost opravljena, evidenca pa kaže 4,1 °C z »Senzor hladilnice« namesto osebe

### Requirement: Alarm ob trajni prekoračitvi
Sistem MORA (SHALL) odpreti alarm, če so vse vrednosti vira vsaj toliko časa, kot traja zakasnitev alarma, zunaj omejitve: tedaj MORA ustvariti zapadlost »izmeri ročno« za predlogo in napravo z oknom 120 minut, obvestiti račune z vrsto `sensor_alarm` in zabeležiti `sensor_alarm.opened`. Na vir SME biti odprt največ en alarm omejitve. Alarm se MORA zaključiti, ko je vrednost spet znotraj omejitve in je ročna meritev vnesena; vodja kuhinje ali lastnik MORATA imeti možnost potrditve alarma z razlogom.

#### Scenario: Odtaljevanje ni alarm
- **WHEN** senzor 20 minut sporoča 8 °C in nato spet 4 °C (zakasnitev alarma 30 minut)
- **THEN** alarma ni

#### Scenario: Hlajenje ne deluje
- **WHEN** senzor 35 minut sporoča več kot 7 °C
- **THEN** nastanejo alarm, ploščica »Ročno izmeri hladilnico« na strani Danes in e-pošta vodji kuhinje; ročna meritev 9,4 °C kot vedno zahteva takojšnji ukrep

### Requirement: Izpad senzorja
Sistem MORA (SHALL) odpreti in sporočiti alarm izpada, če aktivni vir dlje od svojega časa izpada ni poslal vrednosti in lokacija nima dneva zaprtja, ter ga zaključiti z naslednjo vrednostjo.

#### Scenario: Prazna baterija
- **WHEN** senzor »Hladilnica« 70 minut ni poslal ničesar (čas izpada 60 minut)
- **THEN** vodja kuhinje prejme »Senzor hladilnice ne pošilja že 70 minut«

### Requirement: Senzorski vnosi brez osebe
Sistem MORA (SHALL) vnose senzorja shraniti brez izvajalca, vendar samo z rezultatom »v redu«; podatkovna baza MORA vsak drug vnos brez izvajalca zavrniti. Veriga zgoščenih vrednosti MORA take vnose vsebovati z `performedBy: null` in `recordedBy: sensor:<Quelle>`.

#### Scenario: Vnos brez osebe prek API
- **WHEN** ključ API poskusi poslati vnos brez osebe in brez senzorja
- **THEN** sistem zahtevo zavrne z `performer-required`
