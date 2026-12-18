## ADDED Requirements

### Requirement: Lokacije
Sistem MORA (SHALL) za vsako organizacijo voditi eno ali več lokacij z imenom in naslovom; vsaka obstoječa organizacija MORA ob migraciji dobiti lokacijo s svojim imenom, ki se ji dodelijo vse naprave in zapadlosti. Naprave MORAJO pripadati natanko eni lokaciji, predloge brez povezave z napravami in dnevi zaprtja pa eni lokaciji ali vsem. Zadnje aktivne lokacije in lokacije z aktivnimi napravami se NE SME arhivirati. Veriga zgoščenih vrednosti MORA ostati ena na organizacijo.

#### Scenario: Druga lokacija
- **WHEN** kavarna ustvari drugo lokacijo »Tržnica« z dvema hladilnikoma
- **THEN** predloga čiščenja brez vezave na lokacijo ustvari zapadlost za vsako lokacijo, meritve hlajenja pa se pojavijo samo na posamezni lokaciji

#### Scenario: Dan zaprtja samo na tržnici
- **WHEN** je nedelja dan zaprtja samo za »Tržnico«
- **THEN** v nedeljo nastanejo zapadlosti samo na drugi lokaciji

### Requirement: Območja
Sistem MORA (SHALL) za vsako lokacijo voditi območja (prostore) z imenom, barvo in vrstnim redom, omogočiti dodelitev naprav in predlog brez povezave z napravo območju ter stran Danes združiti po območjih, zapadlosti brez območja nazadnje. Arhiviranje območja MORA odstraniti dodelitev njegovih naprav in predlog, ne da bi spremenilo vnose.

#### Scenario: Danes po prostorih
- **WHEN** ima kuhinja območja »Kuhinja«, »Hladilnica« in »Skladišče«
- **THEN** Danes pokaže ploščice pod temi naslovi v tem vrstnem redu

### Requirement: Lokacija v dnevu, evidenci in izvozu
Sistem MORA (SHALL) omogočiti filtriranje strani Danes, evidence, odstopanj, pomanjkljivosti, izvoza in povezave za pregled po lokaciji; če ima organizacija več kot eno lokacijo, MORA Danes navesti izbrano lokacijo in ponuditi preklop, PDF za pregled pa MORA brez filtra imeti poseben razdelek za vsako lokacijo.

#### Scenario: Povezava za pregled ene lokacije
- **WHEN** lastnik ustvari povezavo za pregled samo za »Tržnico«
- **THEN** pregledovalka vidi samo vnose, odstopanja in vrzeli te lokacije

### Requirement: Profil postaje
Sistem MORA (SHALL) omogočiti, da se vsakemu računu postaje s pravico pisanja `settings` dodelijo lokacija, privzeti jezik in ponujeni jeziki (`station_profile.updated`); postaja MORA videti in vnašati samo zapadlosti in naprave svoje lokacije. Račun postaje brez profila MORA uporabljati privzeto lokacijo organizacije.

#### Scenario: Tablica na tržnici
- **WHEN** je stenska tablica dodeljena lokaciji »Tržnica«
- **THEN** njena stran Danes kaže samo zapadlosti tržnice in ne ponuja preklopa lokacije

### Requirement: Pravice za lokacije in območja
Sistem MORA (SHALL) ustvarjanje, spreminjanje in arhiviranje lokacij in območij dovoliti samo s pravico pisanja `plan` ter beležiti kot `site.created|updated|archived` in `area.created|updated|archived`.

#### Scenario: Zaposlena ustvari območje
- **WHEN** zaposleni želi ustvariti območje
- **THEN** API odgovori s 403 in navede `plan:write`
