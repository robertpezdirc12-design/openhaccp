## ADDED Requirements

### Requirement: Jezik vmesnika
Sistem MORA (SHALL) vmesnik v eni namestitvi ponuditi v nemščini (`de`) in angleščini (`en`). Jezik se MORA določiti po vrstnem redu: shranjena izbira prijavljenega računa, sicer izbira te naprave (piškotek `ui_lang`), sicer privzeti jezik gostitelja (gostitelji iz `EN_HOSTS` angleščina, vsi drugi nemščina). Sedem jezikov vnosnih zaslonov MORA ostati nespremenjenih.

#### Scenario: Shranjena izbira preglasi gostitelja
- **WHEN** uporabnik, ki je izbral angleščino, odpre aplikacijo na nemškem gostitelju
- **THEN** je vmesnik v angleščini

#### Scenario: Privzeti jezik gostitelja
- **WHEN** obiskovalec brez izbire odpre prijavo na gostitelju iz `EN_HOSTS`
- **THEN** je prijava v angleščini

### Requirement: Preklop jezika
Sistem MORA (SHALL) ponuditi preklop jezika v vrstici aplikacije, v meniju »Več« na telefonih in na prijavnih straneh, ki drugi jezik navede v tem jeziku. Izbira se MORA shraniti za napravo in, kadar je nekdo prijavljen, za račun. V javni predstavitvi se izbira NE SME shraniti za skupni račun.

#### Scenario: Preklop pri prijavi
- **WHEN** obiskovalec na prijavi izbere »English« in znova naloži stran
- **THEN** ostane prijava v angleščini

#### Scenario: Predstavitev
- **WHEN** obiskovalec v predstavitvenem računu preklopi na angleščino
- **THEN** račun ostane brez shranjenega jezika in naslednji obiskovalec vidi privzeti jezik svojega gostitelja

### Requirement: Besedilni katalogi
Vsako besedilo vmesnika, vsako sistemsko sporočilo API, vsako e-poštno sporočilo, vsak PDF in vsak izvoz MORA (SHALL) izvirati iz besedilnega kataloga z nemškim izvirnikom in angleško različico. Manjkajoče angleško besedilo MORA biti zaznano ob gradnji. Dokumenti o težavah API MORAJO odgovoriti v jeziku zahteve in poslati `Content-Language`.

#### Scenario: Težava v angleščini
- **WHEN** neprijavljeni klic v angleščini zahteva `/api/v1/auth/me`
- **THEN** je naslov težave »Please sign in.«

### Requirement: Pravna podlaga ostaja evropska in nemška
Angleška različica MORA (SHALL) biti prevod: omejitve, obveznosti in pravne podlage MORAJO ostati enake in navedene z imeni (Uredba (ES) št. 852/2004, LMHV, IfSG in druge). Angleška različica se NE SME prilagoditi britanskemu ali ameriškemu pravu. Predstavitveni podatki ostanejo, kot so ustvarjeni.

#### Scenario: Omejitev v angleščini
- **WHEN** uporabnik z angleškim vmesnikom pogleda omejitev
- **THEN** vir navede isti evropski ali nemški predpis kot nemška različica
