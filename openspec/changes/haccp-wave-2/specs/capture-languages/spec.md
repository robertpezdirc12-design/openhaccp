## ADDED Requirements

### Requirement: Vnosni zasloni v sedmih jezikih
Sistem MORA (SHALL) strani Danes, vnos, skupinski vnos, izbiro osebe, vnos kode PIN, obvestila o delu brez povezave, seznam sporov in prijavo dogodka prikazati v nemščini, angleščini, turščini, poljščini, romunščini, ukrajinščini in arabščini; če prevod manjka, MORA prikazati nemško besedilo. Administrativne strani (Načrt, Ekipa, Evidenca, Odstopanja, Izvoz, Nastavitve), PDF, CSV, XLSX in e-pošta MORAJO ostati nemški. Vsak katalog MORA vsebovati vse ključe nemškega kataloga; to preverja test.

#### Scenario: Vnos v turščini
- **WHEN** zaposleni z jezikom turščina odpre ploščico »Hladilnik 1«
- **THEN** so gumbi, navodila in sporočila o napakah pri vnosu v turščini, omejitev in temperatura pa ostaneta v števkah 0–9 z °C

#### Scenario: Administracija ostane nemška
- **WHEN** vodja kuhinje z jezikom poljščina odpre evidenco
- **THEN** je evidenca v nemščini

### Requirement: Jezik po osebi in postaji
Sistem MORA (SHALL) ob osebni prijavi uporabiti želeni jezik povezane osebe (sicer nemščino) in na strani Danes ponuditi preklop jezika, ki velja na napravi in se po želji shrani kot osebni jezik. Postaja MORA imeti privzeti jezik in izbor ponujenih jezikov; po izbiri osebe na postaji se MORA vnos prikazati v njenem jeziku in po shranitvi ali 60 sekundah brez vnosa vrniti v jezik postaje.

#### Scenario: Preklop na postaji
- **WHEN** na postaji s privzeto nemščino zaposlena Olena (ukrajinščina) izbere svoje ime
- **THEN** se vnos kode PIN in vnos prikažeta v ukrajinščini, po shranitvi pa Danes spet kaže nemščino

#### Scenario: Shranitev osebnega jezika
- **WHEN** kuhar na telefonu izbere romunščino in se dotakne »Shrani kot moj jezik«
- **THEN** je romunščina njegov želeni jezik v ekipi in na vsaki postaji

### Requirement: Smer pisanja od desne proti levi
Sistem MORA (SHALL) vnosne zaslone v arabščini prikazati od desne proti levi (`dir="rtl"` samo v območju vnosa), zrcaliti smerno odvisne simbole in številke, temperature, ure ter omejitve prikazati kot odsek od leve proti desni s števkami 0–9, da se »−18 °C« ne preuredi. Navigacija aplikacije se pri tem NE SME zrcaliti.

#### Scenario: Zamrzovalna skrinja v arabščini
- **WHEN** nekdo v arabščini odpre zamrzovalno skrinjo z omejitvijo največ −18 °C
- **THEN** je besedilo poravnano desno, gumb za nazaj kaže desno, omejitev pa je »≤ −18,0 °C« z latinskimi števkami

### Requirement: Prevedena besedila predlog
Sistem MORA (SHALL) ime, uvod, oznake polj, pomoč, možnosti izbire in predloge takojšnjih ukrepov priloženih predlog ponuditi v vseh šestih dodatnih jezikih, za vsako besedilo le, dokler se besedilo organizacije ujema z nemškim besedilom paketa. Besedila, ki jih je lastnik spremenil ali ustvaril sam, MORAJO biti v nemščini. Vnosi shranjujejo le vrednosti; prevodi NE SMEJO biti del verige zgoščenih vrednosti.

#### Scenario: Spremenjena oznaka polja
- **WHEN** lastnik oznako »Temperatur« v predlogi temperature hlajenja spremeni v »Temperatur innen hinten«
- **THEN** angleški vnos za to polje pokaže »Temperatur innen hinten«, za vsa nespremenjena besedila pa angleščino

### Requirement: Sporočila o napakah v jeziku vnosa
Sistem MORA (SHALL) kode napak strežnika pri vnosu (na primer `corrective-action-required`, `performer-required`, `pin-invalid`, `performed-in-future`, `photo-required`) razložiti v jeziku vnosa in pri neznanih kodah prikazati nemški naslov strežnika.

#### Scenario: Takojšnji ukrep v poljščini
- **WHEN** nekdo v poljščini shrani 9,1 °C brez takojšnjega ukrepa
- **THEN** vnos v poljščini vpraša po takojšnjem ukrepu in pokaže prevedene predloge
