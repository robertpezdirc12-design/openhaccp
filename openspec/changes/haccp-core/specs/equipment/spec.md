## ADDED Requirements

### Requirement: Naprave in merilna mesta
Sistem MORA (SHALL) voditi naprave in merilna mesta z imenom, vrsto (na primer hladilnik, hladilnica, zamrzovalnik, zamrzovalna skrinja, vitrina, naprava za ohranjanje toplote, cvrtnik, hitri ohlajevalnik, termometer, rezervoar za vodo, vozilo), lokacijo, identifikatorjem in profilom omejitev. Uporabniki s pravico pisanja `plan` MORAJO naprave lahko ustvarjati, spreminjati, jim dodeljevati predloge in jih arhivirati; arhivirane naprave ne ustvarjajo več zapadlosti in ostanejo vidne v starih vnosih. Imena MORAJO biti med nearhiviranimi napravami enolična.

#### Scenario: Ustvarjanje in dodelitev naprave
- **WHEN** vodja kuhinje ustvari »Hladilnik kuhinja 2« s profilom »Splošno hlajena živila« in ga dodeli predlogi »Temperatura hlajenja«
- **THEN** se od danes za napravo prikaže zapadlost na strani Danes, revizijski dnevnik pa vsebuje `equipment.created`

### Requirement: Profili omejitev s pravno podlago
Sistem MORA (SHALL) za vsako organizacijo voditi profile omejitev z najmanjšo in/ali največjo vrednostjo, pravno podlago in virom https ter jih ponuditi z naslednjimi prednastavitvami: splošno hlajena živila največ +7 °C (BfR »Sicher verpflegt«; Uredba (ES) št. 852/2004, Priloga II, poglavje IX, točka 5), meso +7 °C, perutninsko meso +4 °C, mesni pripravki +4 °C, drobovina +3 °C, mleto meso +2 °C (vsakokrat Tier-LMHV, Priloga 5), zamrznjena živila −18 °C (TLMV § 2; Uredba (ES) št. 37/2005), prodajna zamrzovalna skrinja −15 °C (TLMV § 2 odst. 4, kratkotrajno zvišanje za največ 3 °C), ohranjanje toplote najmanj 65 °C, temperatura v sredici najmanj 72 °C (BfR »Sicher verpflegt«), Cook & Chill največ +4 °C (BfR). Pravna podlaga in vir MORATA stati ob vrednosti v vmesniku in PDF.

#### Scenario: Viden vir
- **WHEN** nekdo meri na napravi s profilom »Mleto meso«
- **THEN** vnos pokaže »največ 2 °C · Tier-LMHV Priloga 5« s povezavo na vir

### Requirement: Sprememba profila kot nova različica
Sistem MORA (SHALL) spremembo profila omejitev shraniti kot novo različico z obrazložitvijo, staro pustiti nespremenjeno in zabeležiti `limit_profile.changed` s staro in novo vrednostjo. Profili iz pravnih predpisov (Tier-LMHV Anlage 5, TLMV § 2) SMEJO postati samo strožji. Profil ohranjanja toplote MORA biti nastavljiv med 65 °C in 60 °C (stališče BfR o ohranjanju toplote: najmanj 60 °C), ne nižje.

#### Scenario: Ohranjanje toplote pri 60 °C
- **WHEN** lastnik z obrazložitvijo nastavi ohranjanje toplote na 60 °C
- **THEN** za nove vnose velja 60 °C, starejši še kažejo 65 °C, revizijski dnevnik pa vsebuje spremembo

#### Scenario: Omilitev zakonskega profila
- **WHEN** nekdo profil mletega mesa nastavi na +4 °C
- **THEN** sistem to zavrne in navede Tier-LMHV Anlage 5

### Requirement: Omejitev naprave preglasi predlogo
Sistem MORA (SHALL) za temperaturno polje, ki omejitev prevzame od naprave, uporabiti profil naprave, sicer pa profil ali vrednost predloge. Vsak vnos MORA shraniti uporabljeno omejitev z različico profila, pravno podlago in virom, da poznejša sprememba ne spremeni ocene starih vnosov.

#### Scenario: Ista predloga, različni omejitvi
- **WHEN** se na »Hlajenju mesa« (profil mletega mesa) in »Hlajenju pijač« (splošni profil hlajenja) z isto predlogo vnese po 5 °C
- **THEN** prvi vnos pomeni odstopanje, drugi pa ne
