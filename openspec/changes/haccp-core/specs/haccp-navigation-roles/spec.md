## ADDED Requirements

### Requirement: Vgrajene vloge HACCP
Sistem MORA (SHALL) vključevati vgrajene vloge lastnik, vodja kuhinje, zaposleni, postaja in pregledovalec s temi pravicami: lastnik piše vse module in bere revizijski dnevnik; vodja kuhinje piše `checks`, `plan`, `deviations`, `staff`, `allergens`, `suppliers`, `haccp`, `exports` in `documents`, bere `persons` in revizijski dnevnik; zaposleni piše `checks` in bere `plan`, `deviations`, `allergens`, `suppliers`, `haccp` in `documents`; postaja piše `checks` in bere `allergens`; pregledovalec bere `checks`, `plan`, `deviations`, `staff`, `allergens`, `suppliers`, `haccp`, `documents` in `exports`.

#### Scenario: Zaposlena spremeni omejitev
- **WHEN** zaposleni želi spremeniti profil omejitev
- **THEN** API odgovori s 403 in navede `plan:write`

#### Scenario: Pregledovalec samo bere
- **WHEN** pregledovalec želi shraniti vnos
- **THEN** API odgovori s 403 in navede `checks:write`

### Requirement: Navigacija računa postaje
Sistem MORA (SHALL) računu, ki ima samo vlogo postaje, v letvi, spodnji vrstici in ukazni paleti pokazati samo Danes in Alergeni ter vse druge poti preusmeriti na Danes; Nastavitve MORAJO manjkati, odjava ostane.

#### Scenario: Postaja na tablici
- **WHEN** račun postaje odpre aplikacijo in obišče `/team`
- **THEN** navigacija pokaže samo Danes in Alergeni, aplikacija pa preusmeri na Danes

### Requirement: Števila odprtega dela HACCP
Sistem MORA (SHALL) `GET /api/v1/overview/counts` razširiti z odprtimi današnjimi zapadlostmi, odprtimi odstopanji ter zapadlimi ali manjkajočimi dokazili, vsakokrat `null` brez pravice branja `checks`, `deviations` oziroma `staff`.

#### Scenario: Števila brez pravice do ekipe
- **WHEN** zaposleni naloži števila
- **THEN** so števila dokazil `null`, vnos Ekipa pa manjka v navigaciji
