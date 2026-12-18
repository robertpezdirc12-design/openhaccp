## Why

Lastniki po zaprtju berejo evidenco doma ali v pisarni, pogosto na napravi s temnim načinom. Aplikacija, prijavne strani in pristajalna stran so imele samo svetlo temo.

## What Changes

- Vsak barvni žeton v `src/web/styles/tokens.css` ima svetlo in temno vrednost (`light-dark()`). Odloča sistem; `data-theme="light|dark"` na `<html>` nastavitev preglasi.
- Nastavitve organizacije ponujajo sistemsko, svetlo in temno predstavitev, shranjeno v napravi.
- `theme-color` sledi temi; posnetki pristajalne strani obstajajo v obeh temah.
- Polje podpisa in koda QR ostaneta temna na beli. Tisk, PDF in e-pošta ostanejo svetli.

Brez sprememb API, dovoljenj, revizijskih dogodkov ali osebnih podatkov.

## Capabilities

### Modified Capabilities
- `platform`: svetla in temna tema.

## Impact

`tokens.css`, `app.css`, `landing.css`, `index.html`, `lib/theme.ts`, nastavitve organizacije, HTML pristajalne strani, `brand.ts`, `vite.config.ts`, `DESIGN.md`. Brez novih odvisnosti.
