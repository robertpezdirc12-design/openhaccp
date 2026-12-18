## ADDED Requirements

### Requirement: Kontrolne predloge z nespremenljivimi različicami
Sistem MORA (SHALL) voditi kontrolne predloge z imenom, kategorijo, področjem veljavnosti (obrat ali po napravi), urnikom in trajanjem hrambe. Polja, pravila, omejitve in predlogi ukrepov predloge MORAJO biti v oštevilčenih različicah, ki jih po shranitvi ni mogoče spremeniti ali izbrisati; vsaka sprememba MORA ustvariti novo različico z opombo o spremembi in biti v revizijskem dnevniku kot `template.version_created`. Vsak vnos se MORA sklicevati na različico, s katero je bil vnesen.

#### Scenario: Nova različica ob spremembi omejitve
- **WHEN** vodja kuhinje spremeni največjo vrednost temperaturnega polja predloge »Ohlajanje« s 7 °C na 5 °C in navede opombo
- **THEN** ima predloga različico 2, včerajšnji vnosi se še sklicujejo na različico 1 in kažejo 7 °C, revizijski dnevnik pa vsebuje `template.version_created`

#### Scenario: Nespremenljiva različica v bazi
- **WHEN** aplikacijska vloga poskusi spremeniti ali izbrisati shranjeno različico predloge
- **THEN** podatkovna baza to zavrne

### Requirement: Vrste polj
Sistem MORA (SHALL) v predlogah ponuditi natanko te vrste polj: temperatura (°C z najmanjšo in/ali največjo vrednostjo), število (enota, najmanjša in/ali največja vrednost), da/ne (pričakovani odgovor), izbira (možnosti, pri vsaki ali šteje kot odstopanje; ali seznam dobaviteljev kot vir), besedilo, ura, datum, fotografija in podpis. Predloga MORA imeti od 1 do 20 polj z enoličnimi ključi; obvezna polja MORAJO biti ob vnosu izpolnjena.

#### Scenario: Da/ne s pričakovanim odgovorom
- **WHEN** ima polje »Embalaža nepoškodovana« pričakovani odgovor Da in nekdo vnese Ne
- **THEN** sistem vnos oceni kot odstopanje

#### Scenario: Izbira z možnostjo odstopanja
- **WHEN** je v polju »Ugotovitev« kontrole škodljivcev možnost »Najdeni iztrebki« označena kot odstopanje in izbrana
- **THEN** sistem vnos oceni kot odstopanje

### Requirement: Pravilo največjega trajanja
Sistem MORA (SHALL) kot edino pravilo poleg omejitev posameznih polj podpirati »največje trajanje med dvema časovnima poljema« v minutah; če je druga ura pred prvo, MORA veljati za uro naslednjega dne. Predloga SME imeti največ tri taka pravila.

#### Scenario: Ohlajanje traja predolgo
- **WHEN** ima predloga »Ohlajanje« pravilo 120 minut med začetkom in koncem in nekdo vnese začetek 13:10 ter konec 15:25
- **THEN** sistem vnos s 135 minutami oceni kot odstopanje

#### Scenario: Prek polnoči
- **WHEN** sta vnesena začetek 23:30 in konec 01:00
- **THEN** sistem izračuna 90 minut

### Requirement: Pravna podlaga in vir pri predlogi in omejitvi
Sistem MORA (SHALL) za vsako predlogo zahtevati pravno podlago in vir https ter enako za vsako omejitev, nastavljeno neposredno v predlogi; oboje MORA biti pri vnosu, v evidenci in PDF za pregled prikazano poleg omejitve. Predlogo brez pravne podlage ali vira MORA zavrniti.

#### Scenario: Omejitev brez vira
- **WHEN** nekdo shrani predlogo z največjo vrednostjo 7 °C brez vira
- **THEN** sistem zahtevo zavrne z dokumentom o težavi, ki navede polje

### Requirement: Predlogi ukrepov
Sistem MORA (SHALL) za vsako različico predloge voditi do 12 predlogov takojšnjih ukrepov, ki so ob vnosu odstopanja na voljo za izbiro.

#### Scenario: Predlogi ob odstopanju
- **WHEN** nekdo na hladilni napravi vnese 9 °C
- **THEN** vnos ponudi predloge predloge in polje za prosto besedilo

### Requirement: Upravljanje predlog
Sistem MORA (SHALL) uporabnikom s pravico pisanja `plan` omogočiti ustvarjanje, preimenovanje, razvrščanje, aktiviranje, deaktiviranje in arhiviranje predlog; predlog z vnosi se NE SME izbrisati. Deaktivirane in arhivirane predloge NE SMEJO ustvarjati novih zapadlosti, njihovi vnosi pa ostanejo vidni.

#### Scenario: Arhiviranje predloge
- **WHEN** lastnik arhivira predlogo »Maščoba za cvrtje«, potem ko cvrtnika ni več
- **THEN** odtlej ne nastajajo več zapadlosti, stari vnosi pa ostanejo v evidenci in PDF
