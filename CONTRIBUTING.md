# Sodelovanje pri OpenHACCP

Varnostnih ranljivosti **ne** prijavljaj javno; upoštevaj [SECURITY.md](SECURITY.md).

## Uporaba v kuhinji

Odpri [zahtevek](https://github.com/krautdawg/openhaccp/issues/new/choose) in opiši, kaj ne deluje, kaj manjka ali kaj zahteva pristojni organ. Programiranje ni potrebno. Dobrodošli so tudi popravki prevodov, ki jih materni govorci še niso pregledali.

Ne objavljaj resničnih imen, dokazil ali poverilnic, niti na posnetkih zaslona.

## Prispevanje kode

Potrebuješ Node 24 in Docker. Nastavitev in preverjanje sta opisana v [README](README.md#lokalni-zagon), pravila pa v [AGENTS.md](AGENTS.md).

1. Večje spremembe najprej opiši v zahtevku.
2. Za spremembo vedenja ustvari spremembo OpenSpec: `npx @fission-ai/openspec new change <name>`. Popravki dokumentacije in tipkarskih napak tega ne potrebujejo.
3. Zahtevek za združitev naj bo majhen in obravnava eno temo. Uspešno morajo prestati `npm run typecheck`, `npm run lint` in `npm test`; ob spremembah uporabniških tokov še `npm run test:e2e`.
4. Nova ali spremenjena omejitev potrebuje vir (predpis, standard DIN ali navodilo pristojnega organa).

## Licenca

OpenHACCP uporablja [AGPL-3.0](LICENSE). S prispevkom soglašaš z objavo pod to licenco.
