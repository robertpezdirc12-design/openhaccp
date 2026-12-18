## ADDED Requirements

### Requirement: Namestitev z izbrano namestitvijo
Vtičnik `openhaccp` MORA (SHALL) biti namestljiv prek `.claude-plugin/marketplace.json` tega repozitorija in svoj strežnik MCP uporabljati izključno na `<instance_url>/mcp`. `instance_url` MORA biti obvezna možnost brez privzete vrednosti. Vtičnik NE SME vsebovati žetonov, skrivnosti, osebnih imen, e-poštnih naslovov ali lokalnih poti in ne sme izvajati kode na računalniku.

#### Scenario: Namestitev in prijava
- **WHEN** nekdo doda tržnico, namesti vtičnik in vnese naslov svoje namestitve
- **THEN** se pod `/mcp` prijavi prek OAuth in pomočnik deluje z njegovimi pravicami

#### Scenario: Odvzem dostopa
- **WHEN** oseba prekine povezavo pod Nastavitve → Pomočniki
- **THEN** naslednji klic pomočnika dobi 401

### Requirement: Veščine za naloge
Vtičnik MORA (SHALL) vsebovati veščine za dnevno stanje, vnos kontrole po nareku, pripravo na živilski nadzor, tedenski pregled in nastavitev obrata iz paketa predlog. Vsaka veščina MORA navesti potrebna orodja, vsako navedeno orodje pa MORA biti na seznamu strežnika za lastnika.

#### Scenario: Neznano orodje
- **WHEN** veščina navede orodje, ki ga strežnik ne ponuja
- **THEN** `tests/agents/plugin.test.ts` ne uspe

### Requirement: Samo izmerjene vrednosti
Veščina NE SME (SHALL NOT) vnesti vrednosti, ki je povezana oseba ni pravkar sama izmerila ali opazila oziroma je ni posredoval senzor, označiti za opravljeno kontrole, ki je nihče ni navedel, vnašati za pretekle dni ali si izmisliti takojšnjega ukrepa. Ob prekoračitvi omejitve MORA osebo vprašati za njen takojšnji ukrep.

#### Scenario: Prekoračena omejitev
- **WHEN** kuharica narekuje »Hladilnik 1 ima 9 stopinj« in je omejitev 7 °C
- **THEN** pomočnik navede vrednost, omejitev in vir, vpraša po takojšnjem ukrepu ter vnese podatek šele z njenim odgovorom kot ukrepom

#### Scenario: Vrednost druge osebe
- **WHEN** oseba pove, da je prej merila sodelavka
- **THEN** pomočnik ničesar ne vnese in pove, naj sodelavka vnese sama

### Requirement: Brez trditev o neizmerjenem
Veščina NE SME (SHALL NOT) trditi, da bo obrat opravil nadzor, da je popolnoma dokumentiran ali skladen s pravom. Rezultat preverjanja verige MORA opisati kot »računsko ujemanje«.

#### Scenario: Priprava na nadzor
- **WHEN** lastnica vpraša, ali je pripravljena na živilski nadzor
- **THEN** pomočnik navede vrzeli, odprta odstopanja, pomanjkljivosti in zapadla dokazila iz sistema, brez napovedi izida
