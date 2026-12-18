## Context

Gostovana izdaja (zasebni razcep) mora tedensko združevati spremembe izvora z največ dvema spremenjenima skupnima datotekama. Razdelek 14 zasnove razcepa navaja potrebne razširitvene točke; ta sprememba jih generično in prazne doda v izvor.

## Goals / Non-Goals

**Cilji:** razcep dodaja kodo samo v `src/cloud/**` in lastne mape `migrations`; brez registracije se izvor vede enako kot prej; natančno izvorno kodo zgrajene slike je mogoče prenesti.

**Ni cilj:** implementacija obračunavanja, kvot ali načina samo za branje; tržnica vtičnikov; nalaganje poljubnih poti med izvajanjem.

## Decisions

1. **Konvencija namesto konfiguracije.** Strežnik naloži `src/cloud/server/index.ts`, kadar obstaja (`existsSync` in dinamični uvoz); splet uporablja Vitejev `import.meta.glob('../cloud/web/index.{ts,tsx}', { eager: true })`, ki je brez datoteke prazen. Razcep ne spreminja skupnih datotek. Obe vstopni točki uporabljata privzeti izvoz, da noben modul med inicializacijo ne uvozi registra (brez uvozne zanke).
2. **Eno nalaganje, več klicateljev.** `loadExtensions()` se memoizira in ga pokličeta `migrate()` in `buildApp()`, zato migracije, testi in strežnik vidijo isti seznam; konfiguracija se preveri ob vsakem klicu.
3. **Migracije:** najprej vgrajene datoteke, nato mape razširitev; evidenca hrani imena, zato podvojeno ime med mapami ustavi migracijo.
4. **Opravila:** vrste razširitev se poiščejo po vgrajeni tabeli; migracija razcepa razširi `job_kind_check`. Neznana vrsta opravilo prekine z razumljivim sporočilom.
5. **Omejitve:** `assertCanAdd(db, organizationId, what, bytes?)` je v poti neposredno pred vstavljanjem ali zapisom datoteke. `writeGuard(req)` teče v obstoječem `onRequest` za poti API po določitvi akterja, za vse metode razen GET, HEAD in OPTIONS; vidi tudi vnos senzorja brez akterja, zato ustavi tudi tak zapis v načinu samo za branje.
6. **Različice pristajalne strani** so označene v HTML (`<!--interest-->`, `<!--signup-->`); strežnik drugo različico odstrani skupaj s prelomom vrstice, zato je izhod brez nastavitve bajtno enak prejšnjemu.
7. **Arhiv vira:** stopnja Alpine z git izvede `git archive HEAD`; `.git` ni več v `.dockerignore`. Brez `.git` stopnja ne zapiše ničesar in `/source` vrne 404. Končna slika kopira celotni `src`, zato razcepov `src/cloud` pride v sliko brez spremembe Dockerfile.

## Risks / Trade-offs

- `git archive HEAD` prezre neobjavljene spremembe: sliko je treba graditi iz čistega drevesa (dokumentirano).
- `.git` poveča kontekst gradnje in ob vsakem commitu razveljavi plast `COPY . .` (to se je dogajalo že prej).
- Besedila razcepa niso tipizirana kot `TextKey`; razcep svoje ključe pretvori.
