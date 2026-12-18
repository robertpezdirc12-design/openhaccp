## ADDED Requirements

### Requirement: Strukturiran koncept HACCP
Sistem MORA (SHALL) za vsako organizacijo voditi koncept HACCP (Uredba (ES) št. 852/2004, člen 5, odst. 1 in 2) z opisom obrata in urejenimi koraki, ki vsebujejo procesni korak, nevarnost, vrsto nevarnosti (biološka, kemična, fizikalna, alergen), nadzorni ukrep, razvrstitev PRP, oPRP ali CCP, omejitev, spremljanje, korektivni ukrep, preverjanje, odgovorno osebo in neobvezno kontrolno predlogo za dokumentiranje spremljanja. Korak CCP MORA imeti omejitev, spremljanje in korektivni ukrep.

#### Scenario: CCP brez omejitve
- **WHEN** nekdo shrani korak »Toplotna obdelava« kot CCP brez omejitve
- **THEN** sistem zahtevo zavrne in navede manjkajočo omejitev

#### Scenario: Povezana predloga
- **WHEN** je CCP »Toplotna obdelava« povezan s predlogo »Temperatura v sredici pri toplotni obdelavi«
- **THEN** koncept vsebuje povezavo na predlogo in njene zadnje vnose

### Requirement: Osnutek in potrjene različice
Sistem MORA (SHALL) spremembe zbirati v natanko enem osnutku, ki nastane iz veljavne različice ali začetne predloge vrste obrata, in omogočiti potrditev z datumom »velja od«; potrjena različica MORA biti v bazi nespremenljiva, vse prejšnje različice pa MORAJO ostati dostopne (praksa v Bremnu: hranjenje dokumentacije 2 leti; aplikacija ne briše različic). Shranitev in potrditev se MORATA zabeležiti kot `haccp_concept.draft_saved` in `haccp_concept.released`.

#### Scenario: Nov jedilnik
- **WHEN** lastnik osnutku doda korak »Kuhanje sous-vide« in ga potrdi od 1. 2.
- **THEN** od 1. 2. velja različica 3, različica 2 ostane dostopna s svojim obdobjem

#### Scenario: Sprememba potrjene različice
- **WHEN** aplikacijska vloga želi spremeniti korak potrjene različice
- **THEN** podatkovna baza to zavrne

### Requirement: Začetna predloga po vrsti obrata
Sistem MORA (SHALL) za vsako vrsto obrata priložiti začetno predlogo koncepta, napisano z lastnimi besedami na podlagi pravnih virov, ki se ob nastavitvi ustvari kot osnutek, če koncept še ne obstaja.

#### Scenario: Nastavitev okrepčevalnice
- **WHEN** okrepčevalnica zaključi nastavitev
- **THEN** obstaja osnutek koncepta s tipičnimi koraki do postrežbe, vključno s cvrtjem in ohranjanjem toplote

### Requirement: Koncept kot PDF
Sistem MORA (SHALL) vsako različico koncepta ustvariti kot PDF z obratom, številko različice, datumom veljavnosti, potrjevalcem, opisom obrata in tabelo korakov.

#### Scenario: PDF veljavne različice
- **WHEN** lastnik prenese PDF veljavne različice
- **THEN** ta pokaže različico, začetek veljavnosti, potrditev in vse korake z razvrstitvijo
