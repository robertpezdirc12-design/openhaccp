## MODIFIED Requirements

### Requirement: Nemški vmesnik s tikanjem
Sistem MORA (SHALL) ponuditi vmesnik, e-pošto in sistemska sporočila v nemščini in angleščini. V nemščini uporabnika tika z »Du«, v angleščini z »you«. Izbiro jezika ureja zahteva »Jezik vmesnika« zmožnosti `ui-language`.

#### Scenario: Neformalno nagovarjanje
- **WHEN** uporabnik z nemškim vmesnikom odpre kateri koli zaslon ali prejme sistemsko e-pošto
- **THEN** ga besedilo nagovarja z »Du« in nikoli z »Sie«

#### Scenario: Angleški vmesnik
- **WHEN** uporabnik preklopi vmesnik v angleščino
- **THEN** ga besedilo nagovarja z »you« v dosledno enakem zapisu

### Requirement: Brez indeksiranja brez dovoljenja
Sistem MORA (SHALL) vsak odgovor pod `/app`, `/api` in na vsakem drugem naslovu razen pristajalne strani poslati z `X-Robots-Tag: noindex, nofollow`; lupina aplikacije MORA vedno vsebovati `<meta name="robots" content="noindex, nofollow">`. Pristajalna stran (`/` in `/landing/…`) SME biti brez te glave samo pri `ALLOW_INDEXING=true`.

#### Scenario: Privzeto
- **WHEN** iskalnik zahteva `/`, `/app/anmelden` ali `/api/v1/health` namestitve brez `ALLOW_INDEXING`
- **THEN** vsi trije odgovori vsebujejo noindex

#### Scenario: Dovoljeno
- **WHEN** je nastavljen `ALLOW_INDEXING=true`
- **THEN** na `/` glava manjka, `/app/anmelden` in `/api/v1/health` pa še vedno vsebujeta noindex

## ADDED Requirements

### Requirement: Aplikacija pod /app
Sistem MORA (SHALL) enostransko aplikacijo s prijavo in vsemi stranmi ponuditi pod `/app` (`/app/anmelden`, `/app/`, `/app/pruefung/<token>`), API pod `/api/v1`, dokumentacijo API pod `/api/docs` in dostop MCP pod `/mcp`. Manifest (`/app/manifest.webmanifest`, začetek in obseg `/app/`) ter storitveni delavec (`/app/sw.js`, obseg `/app/`) MORATA biti pod `/app`. Povezave v e-pošti, povabilih, za geslo, odjavo in pregled ter vrnitev od ponudnika identitete MORAJO kazati na `/app/…`. Stari naslovi brez `/app` se NE SMEJO preusmeriti.

#### Scenario: Povabilo
- **WHEN** lastnik povabi račun
- **THEN** e-pošta vsebuje povezavo na `<PUBLIC_URL>/app/einladung#…`

#### Scenario: Stari naslov
- **WHEN** nekdo odpre `/anmelden`
- **THEN** sistem odgovori s 404 in ne preusmeri

#### Scenario: Brez omrežja
- **WHEN** telefon, ki je aplikacijo na `/app/` že odprl s povezavo, brez omrežja odpre `/app/`
- **THEN** se aplikacija prikaže iz predpomnilnika, pristajalna stran `/` pa se ne predpomni
