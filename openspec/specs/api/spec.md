# api Specification

## Purpose
Dokumentirani REST API pod `/api/v1` z OpenAPI 3.1, ključi API, napakami po RFC 9457, idempotentnostnimi ključi, optimističnim nadzorom sočasnosti in podpisanimi spletnimi kavlji. Vsako dejanje vmesnika uporablja isti javni API.

## Requirements
### Requirement: Enakovrednost API in vmesnika
Sistem MORA (SHALL) vsako dejanje, ki je na voljo človeku, ponuditi kot dokumentirano končno točko pod `/api/v1`; spletni vmesnik MORA uporabljati izključno te javne točke.

#### Scenario: Brez zasebnih končnih točk
- **WHEN** vmesnik izvede dejanje
- **THEN** pokliče končno točko, navedeno v dokumentu OpenAPI

### Requirement: Dokument in dokumentacija OpenAPI
Sistem MORA (SHALL) iz kode ustvariti dokument OpenAPI 3.1 na `/api/v1/openapi.json` in brez prijave ponuditi izrisano referenčno dokumentacijo na `/api/docs`.

#### Scenario: Javna dokumentacija
- **WHEN** anonimni obiskovalec odpre `/api/docs`
- **THEN** se prikaže izrisana referenca API

### Requirement: Dogovori o predstavitvi
Sistem MORA (SHALL) uporabljati JSON s polji `camelCase` in časi ISO 8601; pravno pomembni dnevi se MORAJO prenesti kot `YYYY-MM-DD`.

#### Scenario: Datum brez ure
- **WHEN** se prebere datum rojstva
- **THEN** se vrne kot `YYYY-MM-DD` brez časovnega pasu

### Requirement: Podrobnosti o napaki po RFC 9457
Sistem MORA (SHALL) vsako napako vrniti kot dokument po RFC 9457 s stabilnim URI `type`, nemškim naslovom `title` in ob napaki preverjanja z navedbo napačnih polj.

#### Scenario: Napaka preverjanja
- **WHEN** se ustvari oseba z neveljavnim e-poštnim naslovom
- **THEN** je odgovor 400 ali 422 z `application/problem+json` in navede polje

### Requirement: Idempotentnostni ključi pri ustvarjanju
Sistem MORA (SHALL) pri poteh POST, označenih kot idempotentne (v osnovi ustvarjanje oseb), zahtevati glavo `Idempotency-Key`, shraniti ključ in odgovor za 24 ur ter ob ponovitvi ključa vrniti shranjeni odgovor namesto podvojenega dejanja.

#### Scenario: Ponovitev po časovni omejitvi
- **WHEN** odjemalec ponovi ustvarjanje osebe z istim idempotentnostnim ključem
- **THEN** se vrne prvotni odgovor in druga oseba ne nastane

#### Scenario: Manjkajoč ključ
- **WHEN** je oseba ustvarjena brez glave `Idempotency-Key`
- **THEN** se zahteva zavrne z dokumentom o napaki

### Requirement: Neuspeli poskusi sprostijo idempotentnostni ključ
Sistem MORA (SHALL) za idempotentnostni ključ shraniti samo uspešne odgovore in MORA dovoliti ponovitev neuspele zahteve z istim ključem.

#### Scenario: Ponovitev po napaki preverjanja
- **WHEN** zahteva s ključem K ne prestane preverjanja in se popravljena pošlje z istim ključem K
- **THEN** se oseba ustvari

### Requirement: Optimistični nadzor sočasnosti
Sistem MORA (SHALL) pri virih vrniti `ETag` in pri PATCH ovrednotiti `If-Match`; zastarele zapise zavrne s 412 in zapis obdrži prvo spremembo.

#### Scenario: Sočasno urejanje
- **WHEN** dva skrbnika urejata isto osebo in drugi pošlje zastareli `If-Match`
- **THEN** je drugi zapis zavrnjen s 412

### Requirement: Delne spremembe spreminjajo samo poslana polja
Sistem MORA (SHALL) pri PATCH spremeniti izključno polja v telesu zahteve; neposlana polja se NE SMEJO (SHALL NOT) ponastaviti na privzete vrednosti.

#### Scenario: Preimenovanje vloge
- **WHEN** skrbnik preimenuje lastno vlogo s skritimi polji
- **THEN** skrita polja ostanejo nespremenjena

### Requirement: Dolgotrajni postopki kot opravila
Sistem MORA (SHALL) na dolgotrajne postopke (celotni izvoz, pisma, množično pošiljanje) odgovoriti z `202 Accepted` in virom opravila, katerega napredek je mogoče brati prek `GET /jobs/{id}`.

#### Scenario: Opravilo izvoza
- **WHEN** skrbnik zažene celotni izvoz
- **THEN** prejme 202 z ID opravila in pozneje povezavo do rezultata

### Requirement: Ključi API z vlogo
Sistem MORA (SHALL) skrbnikom omogočiti ustvarjanje ključev API z imenom, vlogo in veljavnostjo največ 365 dni; ključ MORA biti prikazan enkrat, shranjen samo kot zgoščena vrednost in preklicljiv.

#### Scenario: Enkratni prikaz
- **WHEN** je ključ ustvarjen
- **THEN** se skrivnost prikaže enkrat, pozneje pa je vidna samo predpona

#### Scenario: Preklican ključ
- **WHEN** se uporabi preklican ključ
- **THEN** je odgovor 401

### Requirement: Žetoni ne morejo ustvarjati žetonov
Sistem MORA (SHALL) ustvarjanje ključev API dovoliti samo prijavljenim uporabnikom, ne ključem API, tako da razkriti ključ ne more ustvariti dodatnih ključev.

#### Scenario: Ključ poskuša ustvariti ključ
- **WHEN** zahteva, avtenticirana s ključem API, pokliče `POST /api/v1/api-tokens`
- **THEN** API odgovori s 403

### Requirement: Omejevanje hitrosti
Sistem MORA (SHALL) uporabo API po naslovu odjemalca omejiti na `RATE_LIMIT_PER_MINUTE` zahtev na minuto (privzeto 600), s strožjimi omejitvami prijavnih točk; presežne zahteve dobijo 429 in glavo `Retry-After`.

#### Scenario: Presežena omejitev
- **WHEN** naslov v eni minuti pošlje 601. zahtevo
- **THEN** je odgovor 429 z `Retry-After`

### Requirement: Zapisi API v revizijskem dnevniku
Sistem MORA (SHALL) vsak zapisovalni klic API zabeležiti v revizijski dnevnik z imenom ključa.

#### Scenario: Zabeležen zapis s ključem
- **WHEN** ključ integracije spletne strani ustvari osebo
- **THEN** revizijski dnevnik pokaže ustvarjanje z imenom ključa

### Requirement: Podpisani spletni kavlji iz izhodne vrste
Sistem MORA (SHALL) za vsako v reviziji zabeleženo spremembo naročene teme (osebe, opravila, dokumenti) v isti transakciji uvrstiti dostavo spletnega kavlja v vrsto, jo podpisati s HMAC in neuspele dostave ponoviti z naraščajočim zamikom.

#### Scenario: Prejemnik ni dosegljiv
- **WHEN** prejemnik na dostavo person.created odgovori s 500
- **THEN** dostava ostane v vrsti s preštetim poskusom, naslednji poskus pa je podpisan in se ob 2xx označi za dostavljenega

### Requirement: Stabilni ID operacij
Sistem MORA (SHALL) vsaki dokumentirani operaciji dodeliti enoličen in stabilen `operationId`.

#### Scenario: Enolični ID
- **WHEN** se ustvari dokument OpenAPI
- **THEN** si nobeni dve operaciji ne delita `operationId`
