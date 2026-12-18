## ADDED Requirements

### Requirement: Izvoz XLSX
Sistem MORA (SHALL) vnose obdobja z istimi filtri in stolpci kot izvoz CSV dodatno ponuditi kot datoteko XLSX z enim listom, številkami kot številskimi celicami, dnevi kot datumskimi celicami in stolpci lokacija, območje, opomba, način vnosa in odstopanje časa naprave, brez nove odvisnosti, ter izvoz zabeležiti kot `export.csv` z obliko `xlsx`. Besedilne celice, ki se začnejo z `=`, `+`, `-` ali `@`, se MORAJO shraniti kot besedilo, ne kot formula.

#### Scenario: Mesec kot preglednica
- **WHEN** lastnik prenese november kot XLSX
- **THEN** se datoteka odpre v programu za preglednice z eno vrstico na vnos in temperaturami kot številkami

### Requirement: Papirni obrazec ob izpadu
Sistem MORA (SHALL) za predlogo, neobvezno izbrane naprave in 1 do 31 dni ponuditi prazen PDF za tisk, ki za vsak dan in termin vsebuje vrstico s praznimi polji, omejitev s pravno podlago, stolpca za takojšnji ukrep in začetnice ter navodilo za poznejši vnos; dnevi zaprtja MORAJO biti označeni.

#### Scenario: Napovedan izpad elektrike
- **WHEN** vodja kuhinje za »Temperatura hlajenja«, vse štiri hladilne naprave in 7 dni ustvari papirni obrazec
- **THEN** prejme PDF z vrstico za vsak dan, uro in napravo, omejitvijo »največ 7,0 °C« z virom in praznima poljema za vrednost in začetnice

### Requirement: Nove vsebine v PDF za pregled
Sistem MORA (SHALL) v PDF za pregled in povezavi za pregled dodatno ustvariti razdelek za vsako lokacijo (ali pokazati samo izbrano), prikazati oznake »vneseno brez povezave«, »senzor« in »čas naprave odstopa«, prestavljene, enkratne in senzorske zapadlosti, opombe, razdelek dogodkov, razdelek pomanjkljivosti in alarme senzorjev v obdobju.

#### Scenario: PDF z dogodkom in senzorjem
- **WHEN** je decembra prijavljen dogodek in je meritev opravljena s senzorjem
- **THEN** PDF za pregled vsebuje dogodek z ukrepom v razdelku dogodkov in meritev z oznako »senzor«
