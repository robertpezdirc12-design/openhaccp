## ADDED Requirements

### Requirement: Opomba k vnosu
Sistem MORA (SHALL) pri vsakem vnosu sprejeti prosto opombo do 1000 znakov, ki je del verige zgoščenih vrednosti in se pojavi v evidenci, PDF vnosa, PDF za pregled, CSV in XLSX; opomba NE SME nadomestiti zahtevanega takojšnjega ukrepa.

#### Scenario: Opomba o dobavi
- **WHEN** nekdo pri prejemu blaga vnese opombo »Voznik je zamudil 20 minut«
- **THEN** evidenca pokaže opombo pri vnosu

### Requirement: Fotografija ob odstopanju
Sistem MORA (SHALL) pri predlogah z oznako »Fotografija ob odstopanju« vnos z odstopanjem shraniti samo s fotografijo pri takojšnjem ukrepu, sicer pa ga zavrniti s `photo-required`; fotografija MORA biti del takojšnjega ukrepa in s tem verige zgoščenih vrednosti.

#### Scenario: Poškodovano prejeto blago
- **WHEN** se pri predlogi s fotografijo ob odstopanju shrani »Embalaža nepoškodovana: Ne« brez fotografije
- **THEN** se nič ne shrani in vnos zahteva fotografijo

### Requirement: Skupinski vnos obhoda
Sistem MORA (SHALL) za predlogo z vsaj dvema odprtima zapadlostma različnih naprav ponuditi stran z vsemi napravami, vsako z vnosnim poljem in oceno med vnosom; na postaji se oseba in PIN MORATA vnesti samo enkrat na obhod, vsaka vrstica pa MORA postati ločen vnos. Vrstica z odstopanjem MORA zahtevati svoj takojšnji ukrep v isti vrstici, ne da bi blokirala druge.

#### Scenario: Deset hladilnih naprav
- **WHEN** kuharica v obhodu »Temperatura hlajenja« vnese in shrani deset vrednosti
- **THEN** obstaja deset vnosov z njo kot izvajalko in Danes kaže deset opravljenih zapadlosti
