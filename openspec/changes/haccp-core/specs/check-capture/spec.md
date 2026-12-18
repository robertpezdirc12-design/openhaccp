## ADDED Requirements

### Requirement: Danes
Sistem MORA (SHALL) pod `/` prikazati pogled Danes: za vsako odprto zapadlost ploščico s predlogo, napravo, časovnim oknom in omejitvijo, pod njimi danes opravljene in preskočene zapadlosti, zamujene v zadnjih 7 dneh ter »Nov vnos« za predloge po potrebi. Za uporabnike s pravico pisanja `deviations` ali `staff` MORA Danes dodatno šteti odprta odstopanja in zapadla dokazila ter povezovati nanje. Pogled MORA biti uporaben pri širini 390 px brez vodoravnega drsenja.

#### Scenario: Jutranji obhod
- **WHEN** zaposleni ob 07:05 odpre Danes
- **THEN** vidi za vsako hladilno napravo ploščico »Temperatura hlajenja« z »do 09:00« in omejitvijo

### Requirement: Hiter vnos
Sistem MORA (SHALL) omogočiti vnos meritve na plošči, ki se odpre iz ploščice, s številsko tipkovnico za temperaturo in število, velikima gumboma da/ne, časovnima poljema s privzeto vrednostjo »zdaj« in oceno glede na omejitev že med vnosom. Temperaturno meritev znotraj omejitve MORA biti mogoče shraniti z največ tremi vnosi (vrednost, Shrani, na skupni napravi dodatno ime in PIN). Po shranitvi MORA biti ploščica prikazana kot opravljena.

#### Scenario: Meritev znotraj omejitve
- **WHEN** zaposleni na ploščici »Hladilnik 1« vnese 4,5 in shrani
- **THEN** je zapadlost opravljena, vnos je v evidenci in odstopanja ni

### Requirement: Vnos po potrebi
Sistem MORA (SHALL) omogočiti vnose brez zapadlosti za predloge z urnikom »po potrebi«, na primer prejem blaga, temperaturo v sredici po seriji ali ohlajanje; izbirno polje z virom dobaviteljev MORA ponuditi aktivne dobavitelje in shraniti ime ob času vnosa.

#### Scenario: Prejem blaga
- **WHEN** nekdo pod »Nov vnos« izbere prejem blaga in vnese »Frischdienst Nord«, 3 °C in »Embalaža nepoškodovana: Da«
- **THEN** je vnos v evidenci z imenom dobavitelja, tudi če se ta pozneje preimenuje

### Requirement: Fotografije in podpis
Sistem MORA (SHALL) omogočiti izpolnitev fotografskih polj s kamero naprave (JPEG, PNG ali WebP, največ 10 MB) in polj podpisa z obstoječim poljem za podpis; datoteke MORAJO biti povezane z vnosom in dostopne samo pooblaščenim osebam organizacije.

#### Scenario: Fotografiranje dobavnice
- **WHEN** nekdo ob prejemu blaga fotografira dobavnico
- **THEN** vnos v evidenci pokaže fotografijo, druga organizacija pa zanjo prejme 404

### Requirement: Čas naprave in čas strežnika
Sistem MORA (SHALL) pri vsakem vnosu shraniti čas meritve naprave (`performed_at`) in čas shranitve strežnika (`recorded_at`). Čas meritve več kot 5 minut po času strežnika MORA zavrniti, prav tako čas meritve, starejši od 30 dni.

#### Scenario: Ura tablice prehiteva
- **WHEN** tablica pošlje čas meritve 20 minut v prihodnosti
- **THEN** sistem zahtevo zavrne z `performed-in-future` in prosi za preverjanje ure naprave

### Requirement: Brez podvojenega vnosa
Sistem MORA (SHALL) preprečiti drugi vnos opravljene zapadlosti in napotiti na popravek; ponovljena zahteva z istim ključem idempotentnosti MORA vrniti isti vnos, namesto da ustvari drugega.

#### Scenario: Dvojni dotik
- **WHEN** zaposleni dvakrat hitro izbere Shrani
- **THEN** obstaja natanko en vnos
