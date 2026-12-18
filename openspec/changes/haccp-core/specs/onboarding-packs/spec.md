## ADDED Requirements

### Requirement: Paketi predlog po vrsti obrata
Sistem MORA (SHALL) kot podatke v repozitoriju priložiti pakete predlog za restavracijo/kavarno, okrepčevalnico, tovornjak s hrano/tržno stojnico, pekarno/slaščičarno, mesnico (maloprodaja), skupinsko prehrano (catering, menza, kuhinja vrtca) in kmečko trgovino. Vsaka predloga MORA imeti pravno podlago in vir https; omejitve MORAJO biti utemeljene z zakonom, uredbo EU ali objavo BfR. Besedila MORAJO biti lastne formulacije; vsebin standardov DIN, panožnih smernic (npr. DEHOGA), vodnikov IHK, občinskih obrazcev ali predlog drugih ponudnikov se NE SME prevzeti. Kjer pravo ne določa številke (vzorci za hrambo, toleranca termometra, pogostost kontrole škodljivcev), MORA predloga omogočiti nastavitev vrednosti in je ne sme prikazati kot obvezne.

#### Scenario: Vsaka predloga ima vir
- **WHEN** test naloži vse pakete
- **THEN** imata vsaka predloga in vsaka omejitev pravno podlago in vir https ter vsaka definicija prestane preverjanje sheme

#### Scenario: Vzorci za hrambo brez vrednosti DIN
- **WHEN** menza odpre predlogo »Vzorci za hrambo«
- **THEN** sta količina in čas hrambe polji brez vnaprej določene omejitve, vir pa je informativni list BfR

### Requirement: Čarovnik za nastavitev
Sistem MORA (SHALL) po začetni nastavitvi pod `/einrichtung` ponuditi čarovnika, ki vpraša po vrsti obrata, napravah (s predlogi vrste, ime je spremenljivo) in dnevih zaprtja, namesti paket, omogoči dodajanje zaposlenih in konča na strani Danes. Čarovnika MORA biti mogoče kadar koli zapustiti in nadaljevati; dokler ni zaključen, MORA Danes nanj opozarjati uporabnike s pravico pisanja `plan`.

#### Scenario: Okrepčevalnica v petih minutah
- **WHEN** lastnica izbere »Okrepčevalnica«, potrdi dva hladilnika, zamrzovalnik in cvrtnik ter določi ponedeljek kot dan zaprtja
- **THEN** Danes v torek pokaže ploščice za dva hladilnika, zamrzovalnik in maščobo za cvrtje, revizijski dnevnik pa vsebuje `pack.installed`

### Requirement: Ponovna namestitev paketov
Sistem MORA (SHALL) omogočiti ponovno namestitev paketa ali dodatno namestitev drugega paketa brez sprememb obstoječih predlog, naprav, profilov ali vnosov; dodajo se samo manjkajoče predloge (primerjava po ključu predloge), rezultat pa navede, kaj je bilo dodano in kaj ohranjeno.

#### Scenario: Kavarna dobi cvrtnik
- **WHEN** kavarna z nameščenim paketom Restavracija dodatno namesti paket Okrepčevalnica
- **THEN** se dodajo samo manjkajoče predloge, lastne spremembe »Temperature hlajenja« pa ostanejo

### Requirement: Dodatni viri
Sistem MORA (SHALL) za vsak paket pokazati povezave do dodatnih prosto dostopnih virov (npr. register EU nacionalnih smernic za dobro higiensko prakso), ne da bi povzemal njihovo vsebino.

#### Scenario: Povezava na register smernic
- **WHEN** pekarna v čarovniku odpre »Preberi več«
- **THEN** vidi povezavo na register EU, ne pa besedila iz smernic

### Requirement: Predstavitvena organizacija
Sistem MORA (SHALL) za javno predstavitev prek javnega API ustvariti organizacijo »Demo-Imbiss«: paket okrepčevalnice, naprave, ekipo s kodami PIN, dobavitelje, alergene za več jedi, potrjen koncept in vnose zadnjih 14 dni z enim odprtim in enim zaključenim odstopanjem ter enim naknadno vnesenim in enim popravljenim vnosom.

#### Scenario: Predstavitev pokaže vse
- **WHEN** nekdo odpre predstavitev
- **THEN** Danes, Evidenca, Odstopanja, Ekipa, Alergeni in Izvoz kažejo podatke, preverjanje verige pa vrne `ok: true`
