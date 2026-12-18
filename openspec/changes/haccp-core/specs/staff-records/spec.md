## ADDED Requirements

### Requirement: Zaposleni kot razširjene osebe
Sistem MORA (SHALL) zaposlene voditi kot osebe, razširjene z vlogo v kuhinji (na primer lastnik, vodja kuhinje, kuhar, strežno osebje, pomočnik, vajenec, voznik), začetnicami, statusom aktivno/neaktivno, zaposlitvijo od/do, kodo PIN in poljem za želeni jezik (za poznejšo spremembo). Račun JE LAHKO povezan z natanko eno osebo. Spremembe se MORAJO beležiti kot `staff.updated`.

#### Scenario: Novi pomočnik
- **WHEN** vodja kuhinje ustvari »Jonas Becker« kot pomočnika in nastavi PIN
- **THEN** se Jonas prikaže na postaji in v ekipi z označenimi manjkajočimi dokazili

### Requirement: Dokazila IfSG in LMHV
Sistem MORA (SHALL) za vsako osebo voditi dokazila vrst potrdilo zdravstvenega urada IfSG (IfSG § 43 odst. 1), poučitev IfSG s strani delodajalca (IfSG § 43 odst. 4), higiensko usposabljanje (LMHV § 4 s Prilogo 1) in drugo usposabljanje, vsako z datumom, naslednjim datumom zapadlosti, izdajateljem ali ponudnikom, temami, trajanjem, datoteko (PDF ali slika) in podpisom; oprostitev po LMHV § 4 odst. 2 MORA biti mogoče označiti.

#### Scenario: Vnos poučitve
- **WHEN** vodja kuhinje shrani poučitev IfSG z dne 15. 12. 2026 s podpisom zaposlene
- **THEN** dokazilo kot naslednji datum zapadlosti pokaže 15. 12. 2028

### Requirement: Zapadlosti dokazil
Sistem MORA (SHALL) naslednjo poučitev IfSG privzeto določiti 24 mesecev po zadnji (IfSG § 43 odst. 4: vsaki dve leti) in omogočiti nastavitev na 12 mesecev (strožja lokalna praksa); obnovitveno higiensko usposabljanje SME zapasti samo, če je organizacija nastavila interval (LMHV § 4 ne določa fiksnega intervala). Potrdilo IfSG, ki je bilo ob začetku zaposlitve starejše od treh mesecev, MORA biti prikazano kot opozorilo (IfSG § 43 odst. 1). Zapadla dokazila, dokazila, ki zapadejo v 30 dneh, in manjkajoča dokazila aktivnih zaposlenih se MORAJO šteti v Ekipi, na strani Danes (za pravice branja `staff`) in v navigaciji.

#### Scenario: Poučitev kmalu zapade
- **WHEN** je bila zadnja poučitev aktivne zaposlene pred 23,5 meseca
- **THEN** Ekipa in Danes pokažeta »Poučitev zapade čez 15 dni«

#### Scenario: Nastavljena letna poučitev
- **WHEN** lastnik nastavi interval na 12 mesecev
- **THEN** za vse zaposlene takoj velja interval 12 mesecev od zadnje poučitve, tisti, ki niso bili poučeni več kot 12 mesecev, pa so označeni kot zapadli

#### Scenario: Staro potrdilo
- **WHEN** je potrdilo z dne 1. 1. vneseno za zaposlitev od 15. 5.
- **THEN** sistem opozori, da je bilo ob začetku zaposlitve starejše od treh mesecev

### Requirement: Varstvo podatkov zaposlenih
Sistem MORA (SHALL) dokazila, datoteke, vlogo v kuhinji, začetnice, jezik, povezani račun in izvedene vnose vključiti v izvoz podatkov po členu 15 GDPR. Anonimizacija osebe MORA izbrisati dokazila in njihove datoteke (razen ob blokadi izbrisa), PIN, jezik, vlogo in podatke o zaposlitvi, ime zamenjati z »Anonimizirano«, ohraniti začetnice in vnose pustiti nespremenjene (obveznost evidentiranja po členu 5, odst. 4 Uredbe (ES) št. 852/2004); vnosi nato kažejo »<začetnice> (anonimizirano)«, veriga zgoščenih vrednosti pa ostane neokrnjena.

#### Scenario: Anonimizacija nekdanjega kuharja
- **WHEN** lastnik anonimizira Tobiasa Kleina (začetnici TK)
- **THEN** njegovih 300 vnosov kaže »TK (anonimizirano)«, dokazila so izbrisana, preverjanje verige pa vrne `ok: true`

#### Scenario: Izvoz podatkov
- **WHEN** skrbnik ustvari izvoz podatkov za zaposleno
- **THEN** ZIP vsebuje njena dokazila z datotekami in seznam njenih vnosov
