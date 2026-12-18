## ADDED Requirements

### Requirement: Razširitve razcepa brez spreminjanja skupnih datotek
Sistem MORA (SHALL) naložiti datoteko `src/cloud/server/index.ts`, če obstaja, in njen privzeti izvoz (`ServerExtension` ali seznam) registrirati pred migracijami in gradnjo aplikacije: vtičnike Fastify, dodatne vrste opravil, urna opravila, mape migracij, preverjanja konfiguracije in omejitve. Spletna aplikacija MORA (SHALL) vključiti `src/cloud/web/index.ts` ali `.tsx`, če obstaja, in prikazati njegove poti, navigacijo, pasice in besedila. Brez teh datotek se MORA sistem vesti nespremenjeno.

#### Scenario: Ni registriranih razširitev
- **WHEN** nobena razširitev ne obstaja
- **THEN** vsi dosedanji testi uspejo nespremenjeni in vmesnik ne pokaže dodatnih vnosov

#### Scenario: Migracije razširitve
- **WHEN** razširitev navede mapo z `*.sql`
- **THEN** se njene datoteke izvedejo za vgrajenimi, podvojeno ime pa ustavi migracijo z jasnim sporočilom

#### Scenario: Napačna konfiguracija
- **WHEN** preverjanje konfiguracije razširitve sproži napako
- **THEN** se strežnik ne zažene in navede razlog

### Requirement: Razširitveni točki za omejitve in prepoved pisanja
Sistem MORA (SHALL) pred ustvarjanjem lokacije in vira meritev ter pred vsakim nalaganjem datoteke poklicati `assertCanAdd`, pred vsako zapisovalno zahtevo API pa `writeGuard`. Brez registrirane razširitve nobeden NE SME ničesar zavrniti; dokument o napaki, ki ga sproži razširitev, MORA zavrniti zahtevo brez shranjevanja. Bralne zahteve NE SMEJO skozi `writeGuard`.

#### Scenario: Kvota dosežena
- **WHEN** razširitev zavrne ustvarjanje lokacije
- **THEN** API odgovori z njenim dokumentom o napaki in lokacija ne nastane

#### Scenario: Samo branje
- **WHEN** razširitev zavrne vse zapise
- **THEN** zapisovalne zahteve ne uspejo, seznami, vnosi in izvozi pa ostanejo berljivi
