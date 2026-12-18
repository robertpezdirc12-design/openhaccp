# communication Specification

## Purpose
E-pošta osebam prek posrednika SMTP organizacije s predlogami, nadomestnimi spremenljivkami, dnevnikom dostave in seznamom blokiranih naslovov ter pisma kot PDF po DIN 5008 z glavo organizacije.

## Requirements
### Requirement: Izbira prejemnikov z izključitvami
Sistem MORA (SHALL) omogočiti izbor vseh aktivnih oseb ali ročno izbranih prejemnikov ter vnaprej prikazati število in izključene osebe z razlogom (brez e-pošte, odjava, blokada, arhiviranje).

#### Scenario: Seznam izključenih
- **WHEN** je e-pošta naslovljena na izbor, ki vsebuje osebo brez e-poštnega naslova in osebo na seznamu blokiranih
- **THEN** predogled obe navede kot izključeni z razlogoma

### Requirement: Urejevalnik z nadomestnimi spremenljivkami, ki upoštevajo dovoljenja
Sistem MORA (SHALL) ponuditi predogled za poljubno izbrane prejemnike; nadomestne spremenljivke MORAJO upoštevati enaka dovoljenja za polja kot vmesnik, predloge pa se MORAJO izrisovati brez izvajanja kode.

#### Scenario: Občutljivo polje
- **WHEN** predloga uporabi spremenljivko lastnega polja, označenega kot občutljivo
- **THEN** se spremenljivka ne razreši

#### Scenario: Predogled po prejemniku
- **WHEN** pošiljatelj v predogledu izbere prejemnika
- **THEN** se e-pošta prikaže z vrednostmi te osebe

### Requirement: Predloge in sistemske predloge
Sistem MORA (SHALL) omogočiti shranjevanje lastnih predlog in priložiti sistemski predlogi za povabilo k računu in ponastavitev gesla, ki ju organizacija lahko prilagodi.

#### Scenario: Uporaba sistemske predloge
- **WHEN** skrbnik ustvari račun
- **THEN** se povabilo pošlje s sistemsko predlogo »Povabilo« organizacije

### Requirement: Stalen seznam nadomestnih spremenljivk
Sistem MORA (SHALL) ponuditi samo spremenljivke s stalnega seznama (ime, priimek, polno ime, ime organizacije, pri sistemskih predlogah povezava in `custom.<schlüssel>` za neobčutljiva lastna polja), neznane spremenljivke pa v predogledu in e-pošti pustiti vidne.

#### Scenario: Neznana spremenljivka
- **WHEN** besedilo vsebuje `{{kontonummer}}`
- **THEN** predogled in e-pošta pokažeta nespremenjeni `{{kontonummer}}`

### Requirement: Pošiljanje prek SMTP
Sistem MORA (SHALL) pošiljati prek posrednika SMTP organizacije in ponuditi dejanje »Preveri SMTP«.

#### Scenario: Preskusna e-pošta
- **WHEN** skrbnik izvede »Preveri SMTP«
- **THEN** se pošlje preskusna e-pošta in prikaže rezultat

### Requirement: Omejena čakalna vrsta in dnevnik dostave
Sistem MORA (SHALL) e-sporočila uvrstiti v čakalno vrsto z omejeno hitrostjo (sporočila na minuto) ter za vsakega prejemnika voditi vrstico dostave s stanjem in besedilom napake; dostave osebe MORAJO biti dosegljive v njenem zapisu.

#### Scenario: Omejevanje hitrosti
- **WHEN** je čakajočih sporočil več, kot dovoljuje minutna omejitev
- **THEN** se preostala pošljejo v naslednjih minutah in zabeleži stanje dostave za vsakega prejemnika

### Requirement: Zavrnjene dostave in seznam blokiranih
Sistem MORA (SHALL) beležiti sinhrone zavrnitve SMTP po prejemnikih, skrbnikom omogočiti ročno označevanje zavrnjene dostave in te naslove blokirati; blokado naslova MORA biti mogoče preklicati.

#### Scenario: Trajna zavrnitev
- **WHEN** skrbnik dostavo označi kot zavrnjeno
- **THEN** se naslov blokira za prihodnja sporočila

### Requirement: Odjava od neobvezne e-pošte
Sistem MORA (SHALL) e-pošti kategorije e-novic dodati povezavo za odjavo; odjava NE SME preprečiti pošiljanja obvestil, ta prepreči samo blokada naslova.

#### Scenario: Odjavljena oseba še vedno prejme obvestilo
- **WHEN** se osebi, ki se je odjavila od e-novic, pošlje obvestilo
- **THEN** se obvestilo dostavi

### Requirement: Glava pisma
Sistem MORA (SHALL) voditi glavo organizacije (ime, ulica, poštna številka, kraj, e-pošta), ki jo vsako ustvarjeno pismo uporabi kot pošiljatelja, z naslovnim poljem na mestu okenca po DIN 5008.

#### Scenario: Ovojnica z okencem
- **WHEN** je pismo natisnjeno
- **THEN** je naslov prejemnika na mestu okenca, nad njim pa vrstica pošiljatelja organizacije

### Requirement: Pisma v enem PDF za obojestranski tisk
Sistem MORA (SHALL) pisma za več oseb združiti v en PDF, razvrščen po poštni številki, v katerem se vsako pismo začne na sprednji strani.

#### Scenario: Dve enostranski pismi
- **WHEN** se skupaj ustvarita dve enostranski pismi
- **THEN** ima PDF štiri strani, druga in četrta sta prazni, nižja poštna številka pa je prva
