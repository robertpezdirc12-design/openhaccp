## ADDED Requirements

### Requirement: Urniki v dnevnih in mesečnih intervalih
Sistem MORA (SHALL) dodatno voditi urnika »vsakih n dni« (n od 2 do 90 od začetnega datuma) in »vsake 2, 3, 6 ali 12 mesecev na dan v mesecu« (od začetnega meseca, skrajšano na zadnji dan meseca). Zapadlost »vsakih n dni« MORA biti mogoče opraviti do dne pred naslednjo zapadlo izvedbo, zapadlost v mesečnih intervalih pa do konca njenega meseca; če termin pade na dan zaprtja, se MORA premakniti na naslednji odprti dan znotraj tega obdobja.

#### Scenario: Četrtletno preverjanje termometra
- **WHEN** je »Preverjanje termometra« načrtovano vsake 3 mesece prvega dne od januarja 2027
- **THEN** nastanejo zapadlosti januarja, aprila, julija in oktobra, vsaka opravljiva do konca meseca, februarja pa ne

#### Scenario: Vsake 3 dni
- **WHEN** je »Čiščenje ledomata« načrtovano vsake 3 dni od 1. decembra
- **THEN** je 2. decembra zapadlost s 1. še odprta, 4. pa nastane nova

### Requirement: Prestavitev zapadlosti
Sistem MORA (SHALL) uporabnikom s pravico pisanja `plan` ali `deviations` omogočiti enkratno prestavitev odprte ali zamujene zapadlosti za en dan z razlogom od 3 do 300 znakov (`due.postponed`), samo za kategorije čiščenje, kontrola škodljivcev, preverjanje termometra, vzdrževanje, kontrolni seznam, ogled in drugo ter ne za zapadlosti s fiksnimi urami. Predlog za temperaturo, prejem blaga, toplotno obdelavo, ohlajanje, surova jajca, maščobo za cvrtje, vodo, vzorce za hrambo in dogodke se NE SME prestaviti (`not-postponable`). Evidenca in PDF za pregled MORATA prikazati prestavitev s prvotnim koncem okna, razlogom, računom in časom.

#### Scenario: Prestavitev temeljitega čiščenja
- **WHEN** vodja kuhinje v nedeljo zvečer prestavi tedensko temeljito čiščenje z razlogom »Velik dogodek, čiščenje v ponedeljek zjutraj«
- **THEN** je zapadlost odprta do ponedeljka ob 24:00 in ponedeljkov vnos ni naknadno vnesen, vendar je v PDF označen kot prestavljen z razlogom

#### Scenario: Prestavitev temperature hlajenja
- **WHEN** nekdo želi prestaviti meritev hlajenja
- **THEN** sistem zahtevo zavrne z `not-postponable`

### Requirement: Enkratna zapadlost
Sistem MORA (SHALL) uporabnikom s pravico pisanja `plan` ali `deviations` omogočiti ustvarjanje enkratne zapadlosti za predlogo, neobvezno napravo in lokacijo na dan (od danes do 365 dni v prihodnje), z neobvezno uro in opombo (`due.created`); prikazana MORA biti na strani Danes z opombo in kot vsaka zapadlost postati zamujena, opravljena ali preskočena.

#### Scenario: Izvajalec zatiranja škodljivcev pride v četrtek
- **WHEN** lastnik za četrtek ob 10:00 ustvari enkratno zapadlost »Kontrola škodljivcev« z opombo »Spremljanje izvajalca«
- **THEN** Danes v četrtek pokaže to ploščico z opombo in oknom do 12:00

### Requirement: Zaključek območja z enim dotikom
Sistem MORA (SHALL) omogočiti, da se vse odprte dnevne zapadlosti območja opravijo z enim dejanjem, če je vsako obvezno polje njihove predloge polje da/ne s pričakovanim odgovorom »Da« in ima predloga vsaj eno tako polje, nima pa pravila trajanja, seznama pomanjkljivosti ali obvezne fotografije. Za vsako zapadlost MORA nastati ločen vnos, v katerem je na vsako polje da/ne s pričakovanim odgovorom »Da« odgovorjeno z »Da«, neobvezna polja drugih vrst (npr. opomba) pa ostanejo prazna, z izvajalcem (na postaji s PIN) in v verigi zgoščenih vrednosti, vse v eni transakciji, zabeleženi kot `due.area_completed`. Zapadlosti z drugim obveznim poljem, npr. meritvijo, MORAJO ostati odprte in biti prijavljene kot nezaključljive.

#### Scenario: Čiščenje pomivalnice
- **WHEN** so v območju »Pomivalnica« odprte štiri zapadlosti čiščenja s točkami da/ne in neobvezno opombo ter temperatura pomivalnega stroja in nekdo izbere »Zaključi območje«
- **THEN** so štiri čiščenja opravljena vsako z vnosom »Da« in prazno opombo, temperatura pomivalnega stroja pa ostane odprta
