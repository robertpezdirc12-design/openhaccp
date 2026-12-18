## MODIFIED Requirements

### Requirement: Dovoljenja modulov in vgrajene vloge
Sistem MORA (SHALL) za vsak modul dodeliti `none`, `read` ali `write` (osebe, komunikacija, dokumenti, nastavitve, revizija, izvozi, API, kontrole, načrt, odstopanja, ekipa, alergeni, dobavitelji, koncept HACCP) in vključevati vgrajene vloge lastnik, vodja kuhinje, zaposleni, postaja in pregledovalec, ki jih ni mogoče urejati, temveč samo kopirati; število mest ni omejeno. Ključi prejšnjih vlog skrbnik, sodelavec in bralec (`admin`, `staff`, `reader`) se ohranijo za lastnika, zaposlenega in pregledovalca, zato obstoječe dodelitve in ključi API ostanejo veljavni.

#### Scenario: Nespremenljiva vgrajena vloga
- **WHEN** skrbnik ureja vgrajeno vlogo zaposlenega
- **THEN** sistem zahtevo zavrne in ponudi kopiranje v lastno vlogo

#### Scenario: Obstoječa organizacija po posodobitvi
- **WHEN** organizacija z računom vloge sodelavca izvede migracijo
- **THEN** ima račun vlogo zaposlenega s pravico pisanja kontrol, vlogi vodje kuhinje in postaje pa obstajata
