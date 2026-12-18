# gdpr Specification

## Purpose
Dokazila o soglasjih, rok in seznam za pregled izbrisa, anonimizacija, prepoved brisanja (legal hold), izvoz podatkov po členu 15 GDPR, izbris, ki preživi obnovo varnostnih kopij, in samo nujni piškotki.

## Requirements
### Requirement: Dokazila o soglasjih
Sistem MORA (SHALL) beležiti soglasja po osebi in namenu (e-novice, fotografije, telefonski seznam, drugo), čas podelitve in preklica, vir ter različico besedila; preklic soglasja za e-novice MORA naslov odjaviti z obvestil.

#### Scenario: Preklic
- **WHEN** zaposleni vnese preklic soglasja osebe za e-novice
- **THEN** se zabeležita čas in vir preklica ter oseba izključi iz e-novic

### Requirement: Rok izbrisa po arhiviranju
Sistem MORA (SHALL) za vsako organizacijo voditi rok izbrisa v mesecih (od 1 do 240) po arhiviranju osebe, ki ga skrbnik lahko spremeni v nastavitvah.

#### Scenario: Sprememba roka
- **WHEN** skrbnik nastavi rok izbrisa na 24 mesecev
- **THEN** ta velja za seznam pregledov in sprememba je v revizijskem dnevniku

### Requirement: Pregled hrambe in izbrisa
Sistem MORA (SHALL) našteti arhivirane osebe, katerih zadnja sprememba je starejša od roka izbrisa, z razlogi, ki preprečujejo anonimizacijo; brez potrditve NE SME ničesar izbrisati.

#### Scenario: Seznam za pregled
- **WHEN** je oseba arhivirana dlje od roka izbrisa
- **THEN** se pojavi na seznamu in ostane nespremenjena do potrditve anonimizacije

### Requirement: Anonimizacija
Sistem MORA (SHALL) anonimizirati osebo tako, da izbriše ali zamenja ime, naslov, stike, opombe, lastna polja, soglasja, opravila in izbrisljive datoteke; zapis obdrži neprozoren ID, datoteke v roku hrambe pa ostanejo do njegovega izteka. Prepoved brisanja MORA preprečiti anonimizacijo.

#### Scenario: Blokada zaradi prepovedi brisanja
- **WHEN** skrbnik anonimizira osebo s prepovedjo brisanja
- **THEN** sistem zavrne zahtevo in navede prepoved

#### Scenario: Anonimizirana oseba
- **WHEN** se anonimizira oseba brez prepovedi
- **THEN** njen zapis ne kaže več osebnih podatkov, revizijski dnevnik pa vsebuje dogodek brez imena

### Requirement: Prepoved brisanja
Sistem MORA (SHALL) pooblaščenim uporabnikom omogočiti določitev prepovedi brisanja z razlogom, ki preprečuje anonimizacijo do preklica.

#### Scenario: Prepoved brisanja na seznamu
- **WHEN** zapade izbris osebe s prepovedjo brisanja
- **THEN** se oseba navede z razlogom prepovedi in se ne anonimizira

### Requirement: Izvoz podatkov za posameznika
Sistem MORA (SHALL) skrbnikom omogočiti ustvarjanje ZIP za osebo s strojno berljivim JSON in človeku berljivim PDF z vsemi podatki o njej, vključno z osnovnimi podatki, lastnimi polji, soglasji, datotekami, opravili, poslanimi e-sporočili in revizijskimi vnosi. Vsaka tabela, povezana z osebo, MORA biti v izvozu.

#### Scenario: Popoln izvoz
- **WHEN** skrbnik izbere »Izvoz podatkov (člen 15)« za osebo
- **THEN** ZIP vsebuje JSON in PDF z vsemi podatki o njej

### Requirement: Ponovna uporaba izbrisov ob zagonu
Sistem MORA (SHALL) vsako anonimizacijo (ID organizacije, ID osebe, čas) brez nešifriranih osebnih podatkov zapisati v dnevnik izbrisov in ob zagonu pred sprejemanjem zahtev znova anonimizirati vsako navedeno osebo, ki obstaja in ni anonimizirana, da obnovitev stare varnostne kopije ne vrne izbrisanih oseb.

#### Scenario: Obnovljena varnostna kopija
- **WHEN** je baza obnovljena iz kopije, ustvarjene pred anonimizacijo osebe, in se strežnik zažene
- **THEN** se oseba znova anonimizira pred odgovorom na prvo zahtevo

### Requirement: Samo nujni piškotki
Sistem MORA (SHALL) nastavljati izključno tehnično nujne piškotke (seja) in ne sme nalagati virov tretjih oseb, zato pasica za soglasje ni potrebna.

#### Scenario: Prijavna stran
- **WHEN** obiskovalec odpre prijavno stran
- **THEN** se ne nastavi piškotek in se ne naloži vir tretje osebe
