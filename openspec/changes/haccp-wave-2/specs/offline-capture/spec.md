## ADDED Requirements

### Requirement: Namestljiva aplikacija
Sistem MORA (SHALL) biti namestljiv kot Progressive Web App: manifest na `/manifest.webmanifest` z imenom, kratkim imenom, barvo teme in ikonami iz `src/shared/brand.ts`, začetnim naslovom `/` in prikazom `standalone` ter storitveni delavec na `/sw.js`, ki predpomni lupino aplikacije in zgrajena sredstva. Odgovori pod `/api/` in javni pogled za pregled se v storitvenem delavcu NE SMEJO predpomniti.

#### Scenario: Odpiranje aplikacije brez omrežja
- **WHEN** telefon, ki je aplikacijo enkrat odprl s povezavo, brez omrežja zažene nameščeno aplikacijo
- **THEN** se iz paketa za delo brez povezave prikaže Danes z opozorilom »Brez povezave – vnosi bodo poslani, ko bo omrežje na voljo«

#### Scenario: Brez odgovorov API v predpomnilniku
- **WHEN** nekdo po seji pregleda Cache Storage brskalnika
- **THEN** ne vsebuje odgovorov naslovov pod `/api/`

### Requirement: Paket za delo brez povezave
Sistem MORA (SHALL) pod `GET /api/v1/sync/bundle` za vsako lokacijo ponuditi paket za delo brez povezave z današnjimi in jutrišnjimi zapadlostmi, vsemi aktivnimi predlogami z razrešenimi omejitvami po napravi (tudi po potrebi in dogodek), območji, napravami, dnevi zaprtja naslednjih 7 dni, časovnim razponom za »pozno vneseno«, prevodi besedil predlog in aktivnimi zaposlenimi s prikaznim imenom, začetnicami, oznako nastavljene kode PIN, zaklepom in jezikom. Paket NE SME vsebovati dokazil, telefonskih številk ali e-poštnih naslovov. Naprava MORA paket obnoviti ob vsakem nalaganju strani Danes z omrežjem in vsakih 15 minut ter ga ob odjavi izbrisati.

#### Scenario: Paket brez kadrovskih podatkov
- **WHEN** postaja naloži paket za delo brez povezave
- **THEN** vsebuje imena in začetnice zaposlenih, ne pa dokazil IfSG, telefonskih številk ali e-poštnih naslovov

### Requirement: Čakalna vrsta v napravi
Sistem MORA (SHALL) vnos ali preskok, ki ga brez omrežja ali po 8 sekundah brez odgovora ni bilo mogoče poslati, shraniti v napravi (IndexedDB) z identifikatorjem, ustvarjenim ob vnosu, časom meritve naprave, vrednostmi, fotografijami ter po potrebi osebo in kodo PIN, ter ga poslati, ko je omrežje na voljo. Odgovor strežnika s kodo napake NE SME v čakalno vrsto, temveč se MORA takoj prikazati. Danes in vnos MORATA kazati število neposlanih vnosov, čas zadnjega prenosa in spore; če je najstarejši neposlani vnos starejši od 24 ur, se MORA prikazati opozorilo. Shraniti se NE SME več kot 500 vnosov ali 150 MB fotografij.

#### Scenario: Hladilnica brez signala
- **WHEN** zaposlena v hladilnici brez omrežja shrani 3,5 °C za »Hladilnico«
- **THEN** ploščica kaže »pošiljanje«, vrstica »1 neposlan vnos«, po vrnitvi v Wi-Fi pa je vnos s časom meritve iz hladilnice v evidenci

#### Scenario: Pomnilnik poln
- **WHEN** na napravi čaka 500 vnosov
- **THEN** vnos nadaljnje zapise zavrne z »Pomnilnik je poln – poveži se z omrežjem«

### Requirement: Prenos s potrdili
Sistem MORA (SHALL) na `POST /api/v1/sync/entries` sprejeti do 50 vnosov čakalne vrste in vsakega v ločeni transakciji shraniti po isti poti kot spletni vnos, z oceno, odstopanjem, verigo zgoščenih vrednosti in revizijo. Vsak identifikator SME povzročiti največ en vnos: ponovno poslani vnos MORA vrniti `duplicate` z obstoječim vnosom tudi ob sočasnih zahtevah z istim identifikatorjem; podatkovna baza MORA to zagotoviti z enoličnim identifikatorjem na organizacijo pri vnosu. Rezultat za vsak vnos MORA biti `recorded`, `duplicate`, `obsolete` ali `conflict` s kodo napake.

#### Scenario: Povezava se prekine med prenosom
- **WHEN** naprava istih 12 vnosov pošlje dvakrat, ker prvi odgovor ni prispel
- **THEN** obstaja natanko 12 vnosov in drugi odgovor 12-krat navede `duplicate`

#### Scenario: Dva zavihka naprave pošiljata hkrati
- **WHEN** se ista čakalna vrsta z dvema vnosoma v istem trenutku pošlje dvakrat
- **THEN** obstajata natanko dva vnosa, za vsak identifikator pa en odgovor navede `recorded`, drugi pa `duplicate` z istim vnosom

### Requirement: Čas naprave in pozni vnosi brez povezave
Sistem MORA (SHALL) pri vnosih brez povezave nespremenjeno shraniti čas meritve naprave, iz časa naprave, poslanega ob pošiljanju, in časa strežnika izračunati odstopanje ure naprave ter ga shraniti pri vnosu; pravilo »pozno vneseno« iz `haccp-core` MORA ostati nespremenjeno. Odstopanje več kot 2 minuti MORA vnos označiti z »čas naprave odstopa«; preverjanje prihodnjih časov meritve MORA upoštevati izmerjeno odstopanje, 30-dnevna omejitev pa ne. Vsak vnos brez povezave MORA biti označen z »vneseno brez povezave«.

#### Scenario: Tri ure brez povezave
- **WHEN** je meritev ob 07:10 vnesena brez povezave in poslana ob 10:15 (razpon 60 minut)
- **THEN** ima vnos čas meritve 07:10 ter oznaki »pozno vneseno« in »vneseno brez povezave«

#### Scenario: Ura tablice prehiteva 10 minut
- **WHEN** tablica, katere ura prehiteva 10 minut, pošlje vnos brez povezave
- **THEN** ga sistem shrani s časom naprave, označi »čas naprave odstopa (+10 min)« in ga ne zavrne kot prihodnji čas

### Requirement: Preverjanje kode PIN ob pošiljanju
Sistem MORA (SHALL) na postaji brez povezave zahtevati ime in PIN kot pri spletnem vnosu, PIN v posameznem vnosu čakalne vrste hraniti samo šifriran z neizvoznim ključem naprave in ga po dokončnem rezultatu izbrisati. Naprava NE SME shranjevati zgoščenih vrednosti kod PIN ali sama preverjati kod PIN. Strežnik MORA ob pošiljanju preveriti PIN s pravilom zaklepa iz `station-mode`, enkrat za vsak par osebe in kode PIN v prenosu; napačni ali zaklenjeni PIN MORA vse vnose tega para vrniti kot spor, ne da bi jih shranil.

#### Scenario: Napačni PIN brez povezave
- **WHEN** nekdo brez povezave pod imenom Ayşe z napačnim PIN vnese dve meritvi in ju naprava pozneje pošlje
- **THEN** se nobena ne shrani, naprava ju pokaže pod »Nedodeljeno«, števec Ayşinih napačnih poskusov pa se poveča za ena

#### Scenario: Pravilni PIN brez povezave
- **WHEN** Ayşe brez povezave vnese s pravilnim PIN
- **THEN** jo vnos po pošiljanju navede kot izvajalko in račun postaje kot račun vnosa

### Requirement: Spori in dodelitev zapadlostim
Sistem MORA (SHALL) vnos brez povezave za medtem opravljeno ali preskočeno zapadlost shraniti brez zapadlosti in ga označiti, namesto da bi ga zavrnil; vnos brez povezave brez zapadlosti za načrtovano predlogo MORA dodeliti odprti ali zamujeni zapadlosti iste naprave in lokacije, katere časovno okno vsebuje čas meritve. Ocena uporablja različico predloge, ki je veljala ob meritvi. Preskok brez povezave za medtem opravljeno zapadlost MORA odpasti kot `obsolete`.

#### Scenario: Dve napravi merita isti hladilnik
- **WHEN** tablica in telefon brez povezave oba vneseta »Hladilnik 1« za okno do 09:00
- **THEN** prvi poslani vnos opravi zapadlost, drugi pa je prav tako v evidenci z oznako »zapadlost je bila že opravljena«

### Requirement: Zavrnitev samo z razlogom
Sistem NE SME tiho izbrisati vnesenega, a neshranjenega vnosa; MORA (SHALL) prikazati spore v napravi, omogočiti ponovno pošiljanje po izbiri osebe in kode PIN ter zavrnitev dovoliti samo z razlogom od 3 do 300 znakov s strani vodje kuhinje ali lastnika (lastni račun z `deviations:write` ali PIN osebe s to vlogo v kuhinji). Zavrnitev se MORA zabeležiti kot `sync.discarded` s celotno vneseno vsebino.

#### Scenario: Pomočnik ni več zaposlen
- **WHEN** vnosa brez povezave za medtem arhiviranega pomočnika ni mogoče shraniti in ga vodja kuhinje zavrne z razlogom »Oseba ni več zaposlena, meritev ročno ponovljena«
- **THEN** izgine iz naprave, revizijski dnevnik pa vsebuje `sync.discarded` z vrednostmi, časom meritve in razlogom

#### Scenario: Zaposlena želi zavrniti
- **WHEN** zaposleni brez vloge vodje kuhinje želi zavrniti spor
- **THEN** sistem to zavrne in zahteva PIN vodje kuhinje ali lastnika
