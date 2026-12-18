## ADDED Requirements

### Requirement: Kopiranje predloge
Sistem MORA (SHALL) uporabnikom s pravico pisanja `plan` omogočiti kopiranje predloge pod novim imenom in po potrebi za drugo lokacijo: kopija dobi različico 1 s trenutno definicijo in istim urnikom, brez dodeljenih naprav in povezave s paketom; dogodek `template.copied` vsebuje izvor. Vnosi izvorne predloge se NE SMEJO prenesti na kopijo.

#### Scenario: Načrt čiščenja za tržnico
- **WHEN** lastnik kopira »Dnevno čiščenje« kot »Dnevno čiščenje tržnice« za lokacijo Tržnica
- **THEN** obstaja druga predloga z različico 1 in istimi polji, prevodi paketne predloge pa zanjo ne veljajo

### Requirement: Kopiranje naprave
Sistem MORA (SHALL) omogočiti kopiranje naprave z vrsto, profilom omejitev, območjem in vsemi dodelitvami predlog (privzeto ime »<ime> (kopija)«, po potrebi druga lokacija in območje) ter zabeležiti `equipment.copied`; od kopiranja MORAJO dodeljene predloge za novo napravo ustvarjati zapadlosti, ne pa za že pretekla časovna okna.

#### Scenario: Tretji hladilnik
- **WHEN** vodja kuhinje kopira »Hladilnik 2« kot »Hladilnik 3«
- **THEN** ima Hladilnik 3 isti profil in iste kontrole, Danes pa pokaže naslednjo meritev
