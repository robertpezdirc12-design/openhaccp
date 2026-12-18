## MODIFIED Requirements

### Requirement: Združena navigacija s številom odprtih opravil
Sistem MORA (SHALL) v letvi pokazati Danes, Evidenca in Odstopanja, nato skupino »Obrat« (Načrt, Ekipa, Alergeni, Dobavitelji, Koncept HACCP, Izvoz, Dokumenti) in Nastavitve na dnu; Komunikacija, Opravila in Osebe v navigaciji niso prikazani, njihova koda ostane. Vnosi z odprtim delom MORAJO na desni pokazati število. Števila MORAJO prihajati iz `GET /api/v1/overview/counts`, ki za module brez pravice branja vrne `null`.

#### Scenario: Števila sledijo dovoljenjem
- **WHEN** račun brez pravice do ekipe naloži števila
- **THEN** so števila ekipe `null`, vnos Ekipa pa manjka v letvi

#### Scenario: Letev vodje kuhinje
- **WHEN** se vodja kuhinje prijavi na prenosniku
- **THEN** letev pokaže Danes, Evidenca, Odstopanja, Načrt, Ekipa, Alergeni, Dobavitelji, Koncept HACCP, Izvoz, Dokumenti in Nastavitve, ne pa Komunikacija, Opravila ali Osebe

### Requirement: Spodnja vrstica na telefonih
Sistem MORA (SHALL) pod 861 px namesto stranske letve pokazati spodnjo vrstico z Danes, Evidenca, Odstopanja in Več; Več odpre ploščo z vsemi preostalimi vnosi, tako da ostanejo dosegljive vse poti letve.

#### Scenario: Dokumenti na telefonu
- **WHEN** se oseba na zaslonu širine 390 px dotakne »Več«
- **THEN** plošča med drugim navede Načrt, Ekipa, Alergeni, Izvoz, Dokumenti in Nastavitve

### Requirement: Pregled kot seznam odprtega dela
Sistem MORA (SHALL) začetno stran Danes za uporabnike s pravico pisanja `plan`, `deviations` ali `staff` začeti z »Zdaj na vrsti«: za vsako vrsto odprtega dela vrstica s tem, kaj čaka, zakaj in povezavo do mesta za izvedbo (odprta odstopanja, zapadla dokazila, zamujene kontrole, preostali koraki nastavitve); pod tem sledijo zapadle kontrole. Če nič ne čaka, MORA seznam to povedati.

#### Scenario: Nastavitev odprta
- **WHEN** prvi lastnik takoj po začetni nastavitvi odpre Danes
- **THEN** »Zdaj na vrsti« pokaže nastavitev z »Izberi vrsto obrata« kot naslednjim korakom
