## ADDED Requirements

### Requirement: Račun postaje za skupne naprave
Sistem MORA (SHALL) za skupne naprave (stensko tablico) ponuditi račun z vgrajeno vlogo postaje, ki vidi samo Danes, vnos in seznam alergenov. Pri vsakem vnosu, popravku in preskoku prek računa postaje MORA izvajalec izbrati svoje ime in vnesti štirimestno kodo PIN; brez veljavne kode PIN se NE SME nič shraniti.

#### Scenario: Vnos na stenski tablici
- **WHEN** Ayşe na tablici z računom postaje izbere svoje ime, vnese PIN in shrani 3 °C
- **THEN** vnos navede Ayşe kot izvajalko in račun postaje kot račun vnosa

#### Scenario: Postaja brez kode PIN
- **WHEN** račun postaje pošlje vnos brez osebe in kode PIN
- **THEN** sistem zahtevo zavrne s `performer-required`

### Requirement: Osebna prijava
Sistem MORA (SHALL) vnose sprejemati tudi prek osebne prijave; takrat je izvajalec oseba iz ekipe, povezana z računom, brez kode PIN. Osebni račun brez povezane osebe NE SME shranjevati vnosov in MORA opozoriti na povezavo v ekipi.

#### Scenario: Račun brez osebe
- **WHEN** lastnica, katere račun ni povezan z osebo v ekipi, shrani meritev
- **THEN** sistem zahtevo zavrne z `no-staff-person` in poda povezavo na Ekipo

### Requirement: Pravila in zaklep kode PIN
Sistem MORA (SHALL) sprejeti PIN z natanko štirimi števkami, zavrniti štiri enake števke in naraščajoča ali padajoča zaporedja ter kode PIN kot gesla shranjevati samo kot zgoščene vrednosti Argon2. Po petih zaporednih napačnih vnosih MORA biti PIN osebe zaklenjen 15 minut (`staff.pin_locked`) ali do odklepa s strani vodje kuhinje ali lastnika (`staff.pin_reset`); pravilen vnos ponastavi števec. Odgovor na napačni PIN NE SME razkriti, ali oseba obstaja.

#### Scenario: Pet napačnih vnosov
- **WHEN** je za osebo petkrat zapored vnesen napačni PIN
- **THEN** sistem 15 minut zavrača tudi pravilni PIN in sporoči zaklep

#### Scenario: Preprost PIN
- **WHEN** nekdo želi nastaviti PIN 1234
- **THEN** sistem to zavrne

### Requirement: Izbira osebe
Sistem MORA (SHALL) na postaji pokazati aktivne zaposlene s prikaznim imenom in začetnicami, brez drugih osebnih podatkov, ter osebe brez kode PIN označiti z »PIN manjka«, tako da tam ne morejo vnašati.

#### Scenario: Nova zaposlena brez kode PIN
- **WHEN** zaposlena še nima kode PIN
- **THEN** je njeno ime na postaji sivo z oznako »PIN manjka – vprašaj vodjo kuhinje«
