# ADR 0001: Tehnološki sklad prve izdaje

Datum: 24. 10. 2026. Status: sprejeto.

## Kontekst

Deliverable A (`saaskiller/easyverein/deliverables/A-architecture-plan.md`, zunaj tega repozitorija) predlaga Node 24, NestJS na Fastify, React 19 in Vite s TanStack Router/Query/Table, PostgreSQL 18 s Kysely, RLS, pg-boss, Better Auth, Typst, Caddy in orodje `ovctl`. Lastnik želi preprostejšo rešitev tam, kjer je A za prvo izdajo preobsežen.

## Odločitev

| Področje | Predlog A | Odločitev | Razlog |
|---|---|---|---|
| Ogrodje zaledja | NestJS na Fastify | Fastify 5 z `fastify-type-provider-zod` | Sheme Zod preverjajo vhode, ustvarijo OpenAPI in se delijo s spletno aplikacijo; vsebnik DI ni potreben. |
| Gradnja | Prevedeni TypeScript | Node 24 neposredno izvaja `.ts` (odstranjevanje tipov, `erasableSyntaxOnly`) | Strežnik ne potrebuje gradnje; Vite gradi spletni del. |
| Avtentikacija | Better Auth | Lastne seje (argon2id, zgoščeni žetoni, piškotek HttpOnly) | Približno 150 vrstic in popolni testi. Better Auth ponovno preverimo ob uvedbi TOTP, ključev ali OIDC. |
| Večnajemništvo | `organization_id` in RLS | `organization_id` v vsaki vrstici, filtriranje v kodi, ena organizacija na namestitev | RLS pride z upravljanim večnajemniškim gostovanjem (faza 2). |
| Usmerjanje | TanStack Router | React Router (deklarativni način) | Manj sestavnih delov in brez generiranja kode. |
| Oblikovanje | Ni določeno | CSS z oblikovnimi žetoni | Ena datoteka žetonov in ena slogovna predloga; brez ogrodja pomožnih razredov. |
| Opravila | pg-boss in outbox | Ob prvi funkcionalnosti, ki potrebuje ozadje | V začetni fazi ni opravil v ozadju. |
| Posrednik in delovanje | Caddy in `ovctl` | Slika Docker in Compose; TLS prek upravljavčevega posrednika | `ovctl` je delo po MVP. |
| Mobilno | Samo PWA | Ovoj Capacitor za isto spletno gradnjo, zgrajen s Codemagic | Zahteva lastnika; brez dodatne izvorne kode, razen potrebne za Capacitor. |

Iz A prevzamemo PostgreSQL 18 (`uuidv7()`), Kysely z izključno migracijami SQL naprej, REST in OpenAPI 3.1, napake RFC 9457, celoštevilske cente, revizijski dnevnik samo za dodajanje, uveljavljen s sprožilniki, in sprva nemški vmesnik.

## Posledice

Poznejši sklopi dodajajo odvisnosti le, kadar jih funkcija potrebuje. Vsako odstopanje zabeležimo tukaj ali v novem ADR.
