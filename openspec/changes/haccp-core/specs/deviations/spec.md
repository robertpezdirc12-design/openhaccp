## ADDED Requirements

### Requirement: Samodejni nastanek odstopanja
Sistem MORA (SHALL) za vsak vnos, katerega ocena ne ustreza omejitvi, pričakovanemu odgovoru, možnosti odstopanja ali časovnemu pravilu, v isti transakciji ustvariti odstopanje s kratkim opisom (polje, vrednost, omejitev) in zabeležiti `deviation.created` (korektivni ukrepi po členu 5, odst. 2, točka e Uredbe (ES) št. 852/2004).

#### Scenario: Hladilnik pretopel
- **WHEN** nekdo pri »Hladilniku 1« (največ 7 °C) shrani 9,1 °C s takojšnjim ukrepom
- **THEN** obstaja odprto odstopanje »Hladilnik 1: 9,1 °C nad 7 °C« z ukrepom

### Requirement: Takojšnji ukrep pred shranitvijo
Sistem MORA (SHALL) vnos z odstopanjem shraniti le, če je oseba, ki vnaša, izbrala takojšnji ukrep (predlog predloge) ali ga opisala z besedilom; brez ukrepa MORA API odgovoriti z `corrective-action-required` in oceno, vmesnik pa MORA pokazati predloge. Ukrep MORA biti del vnosa in s tem verige zgoščenih vrednosti.

#### Scenario: Brez ukrepa
- **WHEN** nekdo shrani 9,1 °C brez ukrepa
- **THEN** se nič ne shrani in vnos vpraša »Kaj si takoj storil?« s predlogi

### Requirement: Naknadna kontrola
Sistem MORA (SHALL) uporabnikom s pravico pisanja `deviations` omogočiti, da za odstopanje zahtevajo naknadno kontrolo ob določeni uri; prikaže se kot zapadlost iste predloge in iste naprave na strani Danes, njen vnos pa MORA biti povezan z odstopanjem. Če je naknadna kontrola zahtevana, se odstopanje SME zaključiti šele po njenem vnosu.

#### Scenario: Ponovna meritev čez 30 minut
- **WHEN** vodja kuhinje zahteva naknadno kontrolo za odstopanje na »Hladilniku 1« ob 10:30
- **THEN** Danes ob 10:30 pokaže ploščico »Naknadna kontrola Hladilnik 1«, njen vnos pa se pojavi pri odstopanju

#### Scenario: Zaključek pred naknadno kontrolo
- **WHEN** nekdo želi zaključiti odstopanje pred vnosom naknadne kontrole
- **THEN** sistem zahtevo zavrne z `follow-up-open`

### Requirement: Zaključevanje odstopanj
Sistem MORA (SHALL) odprta odstopanja prikazati v seznamu, najnovejša najprej, in uporabnikom s pravico pisanja `deviations` (lastnik, vodja kuhinje) omogočiti zaključek z opombo od 3 do 1000 znakov; zaključek MORA shraniti čas in račun ter zabeležiti `deviation.closed`. Zaposleni SMEJO odstopanja videti, ne pa zaključiti.

#### Scenario: Zaključek vodje kuhinje
- **WHEN** vodja kuhinje napiše »Tesnilo vrat zamenjano, ponovna meritev 4 °C« in zaključi
- **THEN** je odstopanje zaključeno in tako prikazano v PDF za pregled

#### Scenario: Zaposlena zaključuje odstopanje
- **WHEN** zaposleni želi zaključiti odstopanje
- **THEN** API odgovori s 403 in navede `deviations:write`

### Requirement: Število odprtih odstopanj
Sistem MORA (SHALL) število odprtih odstopanj pokazati v navigaciji in na strani Danes.

#### Scenario: Števec
- **WHEN** sta odprti dve odstopanji
- **THEN** vnos Odstopanja pokaže število 2
