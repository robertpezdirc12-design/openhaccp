# Delo na osnovi OpenApp

Osnova je produktno nevtralna podlaga za majhne upravne aplikacije. Izdelki jo razcepijo; področna logika spada v razcep, ne sem.

- Vedenje je opisano v `openspec/specs/`. Vsak sklop začni z `openspec new change <name>` in ga po združitvi arhiviraj. Preveri z `npx @fission-ai/openspec validate --all --strict`. Uporabljaj samo `validate`, `list`, `show`, `new change` in `archive`.
- Nov področni modul sledi `docs/BUILDING-A-PRODUCT.md`: migracija, dovoljenje modula, pot s shemo zod, revizijski dogodek v isti transakciji, stran, navigacija, test, specifikacija E2E in predstavitveni podatki.
- Vmesnik kliče samo javni API pod `/api/v1`. Vsako dejanje potrebuje pot s shemo zod (samodejno se prikaže v OpenAPI).
- Že izdane migracije nikoli ne spreminjaj; dodaj novo oštevilčeno datoteko v `migrations/`.
- Pravno pomembni dnevi so stolpci `date` in nizi `YYYY-MM-DD`. Morebitni zneski so celoštevilski centi.
- Tabele, povezane s `person`, sodijo v izvoz podatkov (člen 15) in anonimizacijo; to preverjajo testi.
- Identiteto izdelka urejaj samo v `src/shared/brand.ts` in `src/web/styles/tokens.css`. Besedila vmesnika naj podpirajo vse jezike in uporabnika tikajo. Oblikuj samo z žetoni. Oblikovanje: `DESIGN.md`; gradniki področnih strani v `src/web/components/kit/` (referenca na `/design`).
- Lokalno: PostgreSQL na `127.0.0.1:55440` (zbirke s predpono `openhaccp_`), Mailpit SMTP 11125 / UI 18125, aplikacija 3401. Testi: vitest največ 4 delavci, Playwright največ 2. Nikoli ne zaganjaj dveh testnih paketov hkrati.
- Ukazi: `npm run dev`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e`, `npm run build`, `npm run seed:accounts`, `npm run seed:demo`.
- Skrivnosti nikoli ne izpisuj, beleži ali objavljaj v Gitu.
