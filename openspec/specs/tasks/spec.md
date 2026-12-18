# tasks Specification

## Purpose
Opravila z odgovorno osebo in rokom, po potrebi povezana z osebo, kot primer majhnega področnega modula na osnovi.

## Requirements
### Requirement: Opravila
Sistem MORA (SHALL) vsem uporabnikom omogočiti ustvarjanje opravil z odgovorno osebo in rokom, MORA dovoliti spremembe samo ustvarjalcu, odgovorni osebi ali skrbniku in MORA povezano osebo prikazati samo uporabnikom z dovoljenjem za branje oseb.

#### Scenario: Povezana oseba brez pravice branja
- **WHEN** uporabnik brez pravice za branje oseb odpre opravilo, povezano z osebo
- **THEN** se opravilo prikaže brez osebe

#### Scenario: Odprta opravila v pregledu
- **WHEN** ima uporabnik dodeljeno zapadlo opravilo
- **THEN** ga pregled šteje kot odprto, dokler ni označeno kot opravljeno
