## ADDED Requirements

### Requirement: Vnosi samo z dodajanjem
Sistem MORA (SHALL) vnose shranjevati tako, da podatkovna baza zavrne vsako spreminjanje, brisanje in praznjenje tabele vnosov za vsako vlogo, vključno z aplikacijsko. API NE SME ponujati končne točke za spreminjanje ali brisanje vnosa. Podlaga je obveznost posodabljanja in ustrezno dolge hrambe evidenc (Uredba (ES) št. 852/2004, člen 5, odst. 4).

#### Scenario: Sprememba vnosa v podatkovni bazi
- **WHEN** aplikacijska vloga izvede `update check_entry set values = …`
- **THEN** podatkovna baza zahtevo zavrne z »check_entry is append-only«

### Requirement: Popravek kot nov vnos
Sistem MORA (SHALL) popravek shraniti kot nov vnos s sklicem na popravljeni vnos in razlogom od 3 do 500 znakov; prvotni vnos MORA ostati viden, označen kot »popravljeno« in se sklicevati na popravek. Popravki tvorijo verigo brez razvejitev; veljaven je vsakokrat najnovejši vnos verige. Popravek se MORA zabeležiti kot `check.corrected`.

#### Scenario: Popravek zatipka
- **WHEN** nekdo vnos 45 °C na »Hladilniku 1« popravi na 4,5 °C z razlogom »Zatipek, izmerjeno 4,5 °C«
- **THEN** evidenca pokaže oba vnosa, prvega prečrtanega s sklicem, analize pa štejejo 4,5 °C

#### Scenario: Drugi popravek izvirnika
- **WHEN** nekdo želi že popravljeni vnos znova popraviti
- **THEN** sistem to zavrne in napoti na najnovejši vnos verige

### Requirement: Veriga zgoščenih vrednosti
Sistem MORA (SHALL) vnose organizacije zaporedno oštevilčiti in vsak vnos povezati s SHA-256 prek njegove kanonične oblike in zgoščene vrednosti prejšnjega vnosa. Končna točka za preverjanje MORA ponovno izračunati celotno verigo in sporočiti, ali je neokrnjena, koliko vnosov ima, zadnjo zgoščeno vrednost in ob prekinitvi prvo prizadeto številko. Imena NE SMEJO biti del kanonične oblike, da anonimizacija ne prekine verige.

#### Scenario: Veriga neokrnjena
- **WHEN** uporabnik s pravico branja `checks` preveri verigo
- **THEN** sistem odgovori z `ok: true`, številom in zadnjo zgoščeno vrednostjo

#### Scenario: Zaznana manipulacija
- **WHEN** superuporabnik baze ob izklopljenih sprožilnikih spremeni meritev in nato nekdo preveri verigo
- **THEN** sistem odgovori z `ok: false` in številko spremenjenega vnosa

### Requirement: Pozno vneseno
Sistem MORA (SHALL) vnos označiti kot »pozno vneseno«, če je bil shranjen po koncu časovnega okna zapadlosti ali če je med časom meritve in shranitve več od nastavljenega razpona (privzeto 60 minut, nastavljivo od 5 do 1440). Oznaka MORA biti vidna v evidenci, podrobnostih, CSV in PDF za pregled in je NE SME biti mogoče naknadno odstraniti.

#### Scenario: Pozni vnos zvečer
- **WHEN** se jutranja meritev (okno do 09:00) s časom meritve 07:10 shrani ob 18:00
- **THEN** je zapadlost opravljena, vnos pa označen kot »pozno vneseno« z obema časoma

### Requirement: Iskanje po evidenci
Sistem MORA (SHALL) omogočiti filtriranje vnosov v evidenci po obdobju, predlogi, napravi, osebi, rezultatu (v redu ali odstopanje), »pozno vneseno« in »popravljeno«, najnovejši najprej in po straneh; podrobnosti MORAJO pokazati vrednosti, uporabljene omejitve z virom, oba časa, izvajalca, račun vnosa, različico predloge, verigo popravkov in odstopanje.

#### Scenario: Samo odstopanja naprave
- **WHEN** vodja kuhinje filtrira po »Zamrzovalnik 1« in »Odstopanje« za november
- **THEN** seznam pokaže samo te vnose

### Requirement: Prepoznavanje vrzeli
Sistem MORA (SHALL) za obdobje po dnevu in predlogi pokazati, koliko zapadlosti je opravljenih, pozno vnesenih, zamujenih in preskočenih, dneve zaprtja pa označiti kot take.

#### Scenario: Vrzel oktobra
- **WHEN** lastnik odpre pregled za oktober in 12. manjka meritev hlajenja
- **THEN** je 12. za to predlogo označen kot zamujen in ima povezavo za poznejši vnos
