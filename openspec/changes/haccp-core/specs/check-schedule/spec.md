## ADDED Requirements

### Requirement: Urniki
Sistem MORA (SHALL) za vsako predlogo voditi enega od urnikov: dnevno, ob določenih dnevih v tednu, tedensko na dan v tednu, mesečno na dan v mesecu (skrajšano na zadnji dan meseca), večkrat dnevno ob fiksnih urah s toleranco (privzeto 120 minut) ali po potrebi. Pogostosti, za katere pravo ne določa fiksnega ritma (npr. kontrola škodljivcev ali preverjanje termometra), MORAJO biti nastavljive; paketi določajo le predloge. Sprememba urnika se MORA zabeležiti kot `template.updated`.

#### Scenario: Dvakrat dnevno
- **WHEN** ima predloga »Temperatura hlajenja« uri 07:00 in 15:00 ter dve dodeljeni hladilni napravi
- **THEN** ima Danes štiri zapadlosti

#### Scenario: Po potrebi
- **WHEN** ima predloga »Prejem blaga« urnik »po potrebi«
- **THEN** ne ustvarja zapadlosti in je pod »Nov vnos«

### Requirement: Idempotentno ustvarjanje zapadlosti
Sistem MORA (SHALL) ustvarjati dnevne zapadlosti ob prvem odprtju strani Danes in z urnim opravilom v ozadju, tako da večkratno ali sočasno ustvarjanje ne povzroči dvojnikov. Tedenske zapadlosti MORAJO biti opravljive do konca koledarskega tedna, mesečne do konca meseca. Danes ustvarjena predloga NE SME ustvariti zapadlosti za že pretekla časovna okna. Vsi časi veljajo v časovnem pasu organizacije.

#### Scenario: Dve napravi hkrati odpreta Danes
- **WHEN** tablica in telefon hkrati ob 06:00 naložita Danes
- **THEN** obstaja vsaka dnevna zapadlost natanko enkrat

### Requirement: Dnevi zaprtja
Sistem MORA (SHALL) voditi tedenske dneve zaprtja (dneve v tednu) in posamezne dneve ali obdobja (dopust, kolektivni dopust) z razlogom; ob dnevih zaprtja zapadlosti NE SMEJO nastati. Če je dan zaprtja dodan naknadno, MORAJO odprte zapadlosti brez vnosa na te dni odpasti. Tedenska ali mesečna zapadlost na dan zaprtja se MORA premakniti na naslednji odprti dan v svojem obdobju.

#### Scenario: Ponedeljek je dan zaprtja
- **WHEN** je ponedeljek vnesen kot dan zaprtja
- **THEN** Danes v ponedeljek ne kaže zapadlosti, PDF za pregled pa dan pokaže kot dan zaprtja namesto vrzeli

### Requirement: Zamujeno in preskočeno
Sistem MORA (SHALL) odprte zapadlosti po koncu njihovega časovnega okna označiti kot zamujene. Zamujene zapadlosti zadnjih 7 dni MORAJO biti na strani Danes na voljo za poznejši vnos. Zapadlost MORA biti mogoče preskočiti z razlogom (na primer »Naprava odtaljena in prazna«), kar se zabeleži kot `due.skipped` in pokaže v PDF.

#### Scenario: Zamujeno
- **WHEN** meritev ob 07:00 s 120 minutami tolerance do 09:00 ni vnesena
- **THEN** je zapadlost zamujena in se v PDF pojavi kot vrzel

#### Scenario: Preskok z razlogom
- **WHEN** zaposleni preskoči zapadlost »Zamrzovalna skrinja 2« z razlogom »odtaljena, prazna«
- **THEN** ne šteje kot vrzel, PDF in evidenca pa navajata razlog, osebo in čas
