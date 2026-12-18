## ADDED Requirements

### Requirement: Izvorna koda delujoče različice
Slika Docker MORA (SHALL) vsebovati izvorno kodo zgrajenega commita kot `source.tar.gz` (iz `git archive`) in njegov SHA. `GET /source` MORA arhiv ponuditi brez prijave in ob odsotnosti odgovoriti s 404 in razumljivim dokumentom o napaki. Vsaka noga (pristajalna stran, prijava in aplikacija) MORA poleg povezave na repozitorij pokazati »Izvorna koda te različice« na `/source`, če arhiv obstaja.

#### Scenario: Zgrajena slika
- **WHEN** obiskovalec brez prijave odpre `/source` namestitve iz slike
- **THEN** prejme tar.gz delujočega commita z njegovim SHA v glavi `X-Git-Sha`

#### Scenario: Razvoj
- **WHEN** arhiv ne obstaja
- **THEN** `/source` odgovori s 404 »Ta namestitev nima arhiva izvorne kode.« in noga ne pokaže povezave
