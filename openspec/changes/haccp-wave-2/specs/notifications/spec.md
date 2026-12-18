## ADDED Requirements

### Requirement: Takojšnje obvestilo o odstopanju
Sistem MORA (SHALL) v 10 minutah po nastanku odstopanja poslati e-pošto vsem računom, ki prejemajo vrsto `deviation_alert` (privzeto pravica pisanja `deviations`), s predlogo, napravo, vrednostjo, omejitvijo, takojšnjim ukrepom in povezavo; vsako odstopanje SME na račun povzročiti največ eno tako sporočilo. Osebe MORAJO biti v e-pošti navedene samo z začetnicami.

#### Scenario: Hladilnik pretopel
- **WHEN** ob 07:12 nastane odstopanje »Hladilnik 1: 9,1 °C nad 7 °C«
- **THEN** vodja kuhinje do 07:22 prejme e-pošto z vrednostjo, omejitvijo, ukrepom in povezavo, drugi zagon pa ne pošlje nove

### Requirement: Opomnik pred koncem okna
Sistem MORA (SHALL) poslati opomnik računom z vrsto `due_reminder`, ko se odprte zapadlosti s časovnim oknom največ 24 ur končajo v naslednjih `reminder_minutes` (privzeto 30, 0 = izklopljeno); zapadlosti iste lokacije z istim koncem okna MORAJO biti združene v enem sporočilu.

#### Scenario: Jutranji obhod še odprt
- **WHEN** so ob 08:30 odprte tri meritve hlajenja z oknom do 09:00
- **THEN** vodja kuhinje prejme eno sporočilo s tremi napravami, ne treh sporočil

### Requirement: Dnevno poročilo
Sistem MORA (SHALL) enkrat na dan ob nastavljeni uri (privzeto 21:00, časovni pas organizacije) poslati dnevno poročilo računom z vrsto `daily_report`: po lokaciji opravljene, naknadno vnesene, zamujene, preskočene in odprte zapadlosti, danes nastala in še odprta odstopanja, zapadle in zamujene pomanjkljivosti, dokazila, ki zapadejo v 14 dneh (začetnice in vrsta), dokumente, ki potečejo v 30 dneh, in alarme senzorjev. Na dan, ko so vse lokacije zaprte in ni nič odprtega ali novega, se poročilo NE SME poslati.

#### Scenario: Večerno poročilo
- **WHEN** je ura 21:00 in je danes ena meritev zamujena ter eno odstopanje odprto
- **THEN** lastnik prejme poročilo, ki navede oboje in poveže na Evidenco in Odstopanja

#### Scenario: Dan zaprtja
- **WHEN** je ponedeljek dan zaprtja in ni nič odprtega
- **THEN** se v ponedeljek dnevno poročilo ne pošlje

### Requirement: Eskalacija odprtih odstopanj in pomanjkljivosti
Sistem MORA (SHALL) odstopanje, ki je `escalation_hours` (privzeto 24, nastavljivo 1 do 168) po nastanku še odprto, na stopnji 1 sporočiti računom s pravico pisanja `deviations` in vrsto `escalation`, po dvakratnem času pa na stopnji 2 računom z vgrajeno vlogo lastnika. Pomanjkljivost MORA sprožiti stopnjo 1 dan po svojem roku, stopnjo 2 pa `escalation_hours` pozneje. Vsaka stopnja se SME za posamezno odstopanje ali pomanjkljivost in račun poslati le enkrat.

#### Scenario: Odstopanje ostaja odprto
- **WHEN** odstopanje nastane v ponedeljek ob 10:00 in je v torek ob 10:05 še odprto
- **THEN** vodja kuhinje prejme eskalacijo stopnje 1, v sredo po 10:00 pa lastnik stopnjo 2

#### Scenario: Pravočasno zaključeno odstopanje
- **WHEN** je odstopanje zaključeno po 20 urah
- **THEN** eskalacije ni

### Requirement: Nastavitve in odjava
Sistem MORA (SHALL) vsakemu računu z e-poštnim naslovom razen računov postaje omogočiti vklop ali izklop vsake vrste (takojšnje obvestilo, opomnik, dnevno poročilo, eskalacija, alarm senzorja, dokumenti pred potekom) in pošiljanje testnega sporočila; uro dnevnega poročila, predčasnost opomnika in trajanje do eskalacije MORA biti mogoče nastaviti s pravico pisanja `plan`. Vsako sporočilo MORA vsebovati povezavo za odjavo, ki izklopi samo to vrsto za ta račun; spremembe se MORAJO zabeležiti kot `notification_pref.updated`.

#### Scenario: Povezava za odjavo
- **WHEN** kuhar v dnevnem poročilu klikne »Odjavi ta sporočila«
- **THEN** ne prejema več dnevnih poročil, še vedno pa prejema takojšnja obvestila

#### Scenario: Postaja
- **WHEN** račun postaje odpre nastavitve obvestil
- **THEN** API odgovori s 403

### Requirement: Zanesljivo pošiljanje
Sistem MORA (SHALL) obvestila shraniti v izhodno vrsto z enoličnim ključem po računu, vrsti in povodu, omogočiti več strežniških instanc brez dvojnega pošiljanja, neuspešno pošiljanje ponoviti do trikrat po 5, 15 in 60 minutah, jih zadržati med začasno ustavljenim pošiljanjem pošte organizacije in jih po 90 dneh izbrisati. S pravico pisanja `plan` MORA biti mogoče videti stanje zadnjih 100 obvestil brez vsebine.

#### Scenario: Poštni strežnik ni dosegljiv
- **WHEN** poštni strežnik ob takojšnjem obvestilu ne odgovori
- **THEN** je obvestilo v izhodni vrsti kot čakajoče in poskus se ponovi čez 5 minut
