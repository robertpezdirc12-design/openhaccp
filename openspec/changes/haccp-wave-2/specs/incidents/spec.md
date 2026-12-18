## ADDED Requirements

### Requirement: Prijava dogodka
Sistem MORA (SHALL) vsaki organizaciji priložiti predlogo »Prijavi dogodek« (kategorija dogodek, po potrebi) z vrsto (tujek, opaženi škodljivci, okvara naprave, pokvarjena ali sumljiva živila, pritožba gosta, drugo), obveznim opisom, fotografijo in predlogi takojšnjih ukrepov ter na strani Danes in v vnosu pokazati gumb »Prijavi dogodek«, tudi na postaji in brez povezave. Vsaka prijava se MORA shraniti kot vnos z odstopanjem in zahtevati takojšnji ukrep; naknadna kontrola, zaključek, takojšnje obvestilo in eskalacija sledijo pravilom za odstopanja. Obstoječe organizacije MORAJO predlogo dobiti ob prvem zagonu strežnika po posodobitvi.

#### Scenario: Stekleni drobci v solatnem baru
- **WHEN** zaposlena izbere »Prijavi dogodek«, vnese »Tujek«, »Stekleni drobci v solatnem baru«, fotografijo in »Solatni bar izpraznjen in živila zavržena«
- **THEN** obstajata vnos v evidenci in odprto odstopanje vrste dogodek s fotografijo in ukrepom

#### Scenario: Brez opisa
- **WHEN** nekdo shrani dogodek brez opisa
- **THEN** se nič ne shrani in vnos zahteva opis

### Requirement: Dogodki med odstopanji
Sistem MORA (SHALL) pri odstopanjih omogočiti filtriranje po vrsti (kontrola, dogodek, vse), dogodke prikazati z lastno oznako in jih v PDF za pregled našteti v posebnem razdelku z vrsto, opisom, ukrepom, naknadno kontrolo in zaključkom.

#### Scenario: Samo dogodki
- **WHEN** vodja kuhinje med odstopanji izbere »Dogodki«
- **THEN** seznam pokaže samo odstopanja iz prijav dogodkov, odprta najprej
