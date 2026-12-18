---
name: OpenHACCP
description: Lastne kontrole HACCP za tvojo kuhinjo, urejeno dokumentirane
colors:
  petrol-rail: "#0f4c55"
  petrol-raised: "#17606a"
  petrol-deep: "#0a3a41"
  rail-ink: "#e6f0ef"
  rail-ink-muted: "#a9c9c7"
  petrol-soft: "#dcebea"
  tile-grey: "#eceeeb"
  surface-white: "#ffffff"
  ticket-paper: "#fbfaf6"
  sunk-grey: "#e2e6e3"
  thermal-ink: "#121719"
  ink-secondary: "#3f484b"
  ink-meta: "#5a6266"
  hairline: "#d3d8d6"
  control-border: "#7b8487"
  in-order-green: "#1d6b3a"
  in-order-soft: "#e4f2e8"
  overdue-amber: "#8a4b00"
  overdue-soft: "#fdf0d8"
  thermal-red: "#b3261e"
  deviation-soft: "#fbe9e6"
  signal-yellow: "#f0c24b"
  dark-petrol-rail: "#0b3a42"
  dark-petrol-raised: "#1b5c66"
  dark-petrol-light: "#66b8c1"
  dark-petrol-light-hover: "#8fd3da"
  dark-petrol-light-ink: "#06272c"
  dark-petrol-soft: "#153d43"
  dark-steel-ground: "#0f1517"
  dark-steel-surface: "#1a2224"
  dark-ticket-paper: "#262b29"
  dark-steel-raised: "#2a3437"
  dark-ink: "#e9efed"
  dark-ink-secondary: "#bcc7c7"
  dark-ink-meta: "#9dabac"
  dark-hairline: "#354043"
  dark-control-border: "#7f9092"
  dark-in-order-green: "#7fce96"
  dark-in-order-soft: "#173323"
  dark-overdue-amber: "#f2b65e"
  dark-overdue-soft: "#3b2b10"
  dark-thermal-red: "#ff8a7a"
  dark-deviation-soft: "#421c18"
  dark-demo-yellow: "#dcb04a"
typography:
  display:
    fontFamily: "Archivo Variable, Archivo, Arial Narrow, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.01em"
    fontVariation: "'wdth' 82"
  headline:
    fontFamily: "Archivo Variable, Archivo, Arial Narrow, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.1
    fontVariation: "'wdth' 82"
  title:
    fontFamily: "Atkinson Hyperlegible Next Variable, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "Atkinson Hyperlegible Next Variable, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "'tnum'"
  label:
    fontFamily: "Atkinson Hyperlegible Next Variable, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 700
    lineHeight: 1.3
  temperature:
    fontFamily: "Atkinson Hyperlegible Next Variable, system-ui, sans-serif"
    fontSize: "4rem"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "'tnum'"
rounded:
  base: "2px"
  control: "4px"
spacing:
  s-1: "4px"
  s-2: "8px"
  s-3: "12px"
  s-4: "16px"
  s-5: "24px"
  s-6: "32px"
  s-7: "48px"
  s-8: "64px"
components:
  button:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.thermal-ink}"
    rounded: "{rounded.control}"
    height: "48px"
    padding: "0 24px"
  button-primary:
    backgroundColor: "{colors.petrol-rail}"
    textColor: "{colors.surface-white}"
    rounded: "{rounded.control}"
    height: "56px"
  button-primary-hover:
    backgroundColor: "{colors.petrol-deep}"
  big-action:
    backgroundColor: "{colors.petrol-rail}"
    textColor: "{colors.surface-white}"
    typography: "{typography.title}"
    rounded: "{rounded.control}"
    height: "64px"
    width: "100%"
  check-tile:
    backgroundColor: "{colors.ticket-paper}"
    textColor: "{colors.thermal-ink}"
    rounded: "0"
    padding: "12px 16px 20px"
  temperature-input:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.thermal-ink}"
    typography: "{typography.temperature}"
    rounded: "{rounded.control}"
    height: "96px"
  status-pill:
    typography: "{typography.label}"
    rounded: "{rounded.base}"
    height: "32px"
    padding: "0 12px 0 8px"
  input:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.thermal-ink}"
    rounded: "{rounded.control}"
    height: "48px"
---
# Oblikovni sistem: OpenHACCP

## Pregled

**Ustvarjalno vodilo: »Letev za naročila« (Bonschiene)**

Profesionalna kuhinja bere delo z jeklene letve: listki naročil so pripeti v vrsto, najstarejši levo, in se po zaključku odstranijo. OpenHACCP to letev uporabi za dnevne kontrole. Vsaka zapadla kontrola je listek z veliko izpisanim časom; dan je niz listkov na letvi; opravljena kontrola ostane na njej z žigom, namesto da izgine. Ta prepoznavni motiv je samo na treh mestih: CheckTile, DayStrip in prijavna plošča s praznimi listki vrst kontrol. Vse drugo je preprosto, natančno delovno orodje.

Videz je miren in natančen, prilagojen močni kuhinjski svetlobi in mokrim rokavicam: temna petrolejska letev, hladno sivo ozadje ploščic, topel bel papir listkov in skoraj črno črnilo. Zavračamo običajen videz splošnih kontrolnih seznamov SaaS z modro stransko vrstico in zelenimi kljukicami ter igrivost: brez igrifikacije, maskot in konfetov.

Izbrano v nenadzorovanem postopku z naključnim semenom `19ef8b13fd8a51c2`, kandidat 4 od 7 kuhinjskih smeri (barvno označene deske HACCP, dnevne nalepke, emajlirani higienski znaki, letev za naročila, bele ploščice in jeklo, uradni obrazci, trgovske table). Iz zavrnjenih zamisli smo prevzeli načelo, da nič ne izgine, temveč se prekliče (opravljeni listki ostanejo z žigom), in disciplino enega piksla (tanke črte, 2 px vogali, brez mehkih kartic).

**Glavne značilnosti:**
- Petrolejska letev je barva lupine; barve imajo funkcijo, niso okras.
- Listki imajo temno zgornjo črto in perforiran spodnji rob.
- Stanje je vedno označeno z ikono in besedo; rdeča je samo za odstopanja.
- Velike tabelarične številke; enota in omejitev sta vedno vidni.
- Cilji za dotik 48 px, glavna dejanja 56 px in gumbi za palec 64 px.

## Barve

Paleta hladne verige: izrazita petrolejska barva, nevtralne ploščice in papir ter tri barve stanja, vsaka z enim pomenom.

### Primarne
- **Petrolejska letev** (#0f4c55): navigacija, zgornja vrstica telefona, glavni gumbi, izbira in obroba fokusa. Bela na njej ima kontrast 9,6 : 1.
- **Globoka petrolejska** (#0a3a41): stanje glavnega dejanja ob kazalcu. **Dvignjena petrolejska** (#17606a): trenutni vnos v letvi. **Mehka petrolejska** (#dcebea): izbrane vrstice, trenutni zavihek in izbrani odgovor Da/Ne.

### Nevtralne
- **Siva ploščic** (#eceeeb): ozadje. **Bela površina** (#ffffff): vnosi, tabele in plošče. **Papir listkov** (#fbfaf6): samo CheckTile in listki DayStrip. **Poglobljena siva** (#e2e6e3): stanje ob kazalcu in vdolbine.
- **Termično črnilo** (#121719): besedilo in številke, 17 : 1 na beli (AAA). **Sekundarno črnilo** (#3f484b, 8 : 1), **metapodatki** (#5a6266, 5,3 : 1 na sivi). **Tanka črta** (#d3d8d6) med vrsticami; **rob kontrol** (#7b8487, 3,3 : 1) okoli vnosov.
- **Črnilo letve** (#e6f0ef, 8,3 : 1) in **umirjeno črnilo letve** (#a9c9c7, 5,4 : 1) za besedilo na letvi; umirjena barva je tudi barva pritrdilne črte.

### Stanja
- **Zelena za urejeno** (#1d6b3a na #e4f2e8, 5,7 : 1): v redu, opravljeno.
- **Jantarna za zamudo** (#8a4b00 na #fdf0d8, 6 : 1): zamujeno.
- **Termično rdeča** (#b3261e na #fbe9e6, 5,6 : 1): odstopanje, napaka. Druga barva dvobarvnega kuhinjskega tiskalnika označuje pomembno.
- **Odprto** uporablja sekundarno črnilo na beli. **Signalno rumena** (#f0c24b) je samo za pasico predstavitve in fokus na temnih vrsticah.

### Temna tema: kuhinja po zaprtju
Ista imena imajo lastne vrednosti, ne obrata barv: hladno temno jeklo kot ozadje, nekoliko toplejši in svetlejši papir listkov ter petrolejska letev kot velika barvna površina. Navedeni kontrasti so najnižji na pripadajočih površinah; `src/web/styles/tokens.test.ts` preverja obe temi.

- **Ozadje** (#0f1517), **površina** (#1a2224), **papir** (#262b29), **dvignjeno/pod kazalcem** (#2a3437): bližje roki je svetlejše.
- **Črnilo** (#e9efed, 11 : 1), **sekundarno** (#bcc7c7, 7,4 : 1), **metapodatki** (#9dabac, 5,4 : 1). **Tanka črta** (#354043), **rob kontrol** (#7f9092, 3,8 : 1).
- **Petrolejska letev** (#0b3a42) je temnejša in ostane površina. Za povezave in gumbe na temnem jeklu uporabimo **svetlo petrolejsko** (#66b8c1, najmanj 5,2 : 1) s temnim črnilom (#06272c, 6,9 : 1). Izbira: #153d43. Fokus: #8fd3da, 8,6 : 1.
- **Zelena** (#7fce96 na #173323, 7,3 : 1), **jantarna** (#f2b65e na #3b2b10, 7,6 : 1), **rdeča** (#ff8a7a na #421c18, 6,5 : 1). Polni rdeča in zelena uporabljata temno črnilo.
- Vrstice, oznake in pritisnjeni segmenti z `--ink` postanejo svetli in uporabljajo `--ink-inverse`. Besedilo na letvi nikoli ne uporablja `--ink-inverse`.
- **Plošča** (`--plate`, `--plate-ink`) ostane bela s temnim tiskom v obeh temah: polje podpisa (njegov PNG je v PDF), koda QR in glavni gumb na letvi.
- Sence na temnem niso vidne, zato `--shadow-sheet` in `--shadow-pop` dodata tanko črto 1 px.
- Posnetki aplikacije na pristajalni strani obstajajo v obeh temah (`*-dark.webp`, preklop prek `<picture>`); posnetek PDF ostane bel, ker je tak PDF.

**Preklop:** vsak barvni žeton je `light-dark(light, dark)`. Privzeto odloča sistem (`prefers-color-scheme`), `data-theme="light|dark"` na `<html>` ga preglasi. Pod nastavitvami organizacije lahko na posamezni napravi izbereš sistemsko, svetlo ali temno temo (`localStorage`); vgrajena skripta v `index.html` jo nastavi pred prvim izrisom. `theme-color` sledi `BRAND.themeColor` in `BRAND.themeColorDark`. Tisk, PDF in e-pošta so vedno svetli. Javna pristajalna stran nima preklopa in sledi sistemu.

**Pravilo ene rdeče:** rdeča označuje samo odstopanje ali napako. Na zaslonu brez težav je ni.

**Pravilo besede:** nobeno stanje ni izraženo samo z barvo; vsako ima ikono in besedo (v redu, odstopanje, zamujeno, odprto, opravljeno).

## Tipografija

**Naslovi:** Archivo (spremenljiva, širina 82 %, debelina 700) za naslove strani in razdelkov, čase listkov in velike gumbe: zgoščen tisk glave listka.
**Besedilo in številke:** Atkinson Hyperlegible Next (spremenljiva) za vsako oznako, vnos in številko. Zasnovana je za slabovidne: 0 in O ter 1, l in I se razlikujejo, kar je pomembno pri hitrem delu in omejenem znanju jezika. Ničla je prečrtana.

Obe pisavi gostujemo lokalno iz @fontsource; brez zunanjih zahtev. Tabelarične številke veljajo za celotno besedilo.

### Hierarhija
- **Display** (700, 44 px namizno / 32 px telefon, 1,1): naslovi strani.
- **Headline** (700, 24 px): naslovi razdelkov, časi listkov.
- **Title** (700, 20 px): naslovi listkov, legende, veliki gumbi.
- **Body** (400, 17 px, 1,5): besedilo, širina do 70ch.
- **Label** (700, 15 px): oznake polj in stanj; vrstica zavihkov 14 px.
- **Temperature** (700, 64 px, tabelarično): vrednost TemperatureInput.

## Postavitev

Mreža 8 px s polkorakom 4 px (`--s-1` do `--s-8`). Polna širina strani s stranskim odmikom 48 px na računalniku in 16 px na telefonu. Prelom pri 860 px: zgoraj leva petrolejska letev širine 248 px (zložljiva na 72 px), spodaj zgornja petrolejska vrstica in spodnja vrstica zavihkov 64 px. Mreža listkov uporablja `auto-fill, minmax(240-260px, 1fr)`; na telefonu se zložijo čez celotno širino. Pregled na računalniku ohrani stranski stolpec 300 px (današnje stanje).

## Višina in globina

Plosko. Globino ustvarjata barva letve in papir na ploščicah. Sence so samo pri lebdečih elementih: plošče (`-12px 0 32px rgb(18 23 25 / 0.14)`), meniji in pogovorno okno dodatne potrditve (`0 12px 32px rgb(18 23 25 / 0.18)`). Listki nimajo sence; nosi jih perforirani rob.

## Oblike

Skoraj kvadratne: 2 px za oznake in vdolbine, 4 px za kontrole. Med vrsticami so črte 1 px, pod glavami tabel in strani pa črta 1,5 px. Listki imajo zgornjo pritrdilno črto 4 px (`--clip`), perforiran spodnji rob z zobci 8 px (`--perf`, maska CSS `--perf-mask`) in brez zaoblitve.

## Komponente

Gradniki so v `src/web/components/kit/` (ena datoteka `kit.css`); stanja so prikazana na `/design` za skrbnike, s povezavo iz nastavitev. Vhod so lastnosti, izhod dogodki; brez pridobivanja podatkov.

- **BigAction:** gumb za palec, polna širina, 64 px, petrolejski; `secondary` je bel s temnim robom, `danger` termično rdeč. Neobvezna ikona in druga vrstica (`sub`). Onemogočeno in `busy` sta na 55 %.
- **CheckTile:** zapadla kontrola kot listek. Čas z veliko pisavo, naslov, mesto, StatusPill in DueBadge oziroma rezultat ter puščica. Ves listek je gumb; zgornja črta glede na stanje postane jantarna, rdeča ali zelena. Zaključeni listki ostanejo z žigom (povečava 220 ms, edino gibanje gradnikov, izklopljeno pri zmanjšanem gibanju).
- **TemperatureInput:** polje 96 px, tabelarične številke 64 px, enota v polju, spodaj »Omejitev: največ 7 °C« in nato »Znotraj omejitve« (zelena, kljukica) ali »Zunaj omejitve: evidentiraj odstopanje« (rdeča, opozorilo). Decimalna tipkovnica (`inputMode="decimal"`), vejica ali pika in gumb ± 64 px, saj številne tipkovnice nimajo minusa. `tempState()` in `parseTemp()` sta izvoženi in testirani.
- **YesNo:** dve izbirni polji po 72 px; izbrano je mehko petrolejsko s 3 px robom. Neobvezni razlog se prikaže samo pri odgovoru, ki ga potrebuje.
- **StatusPill:** ikona in beseda, 32 px, rob 1,5 px v barvi stanja na mehki podlagi.
- **DueBadge:** »zapade ob 18:00«, »zapade čez 20 min«, »zamujeno od 13:30« (jantarno, krepko). `now` je lastnost.
- **SignOff:** ime ali začetnice (obvezno, 56 px) in neobvezen podpis na obstoječem SignaturePad.
- **DeviationNote:** rdečkasta plošča, oznaka »Odstopanje: 9 °C«, nato obvezni vprašanji »Kaj ni bilo v redu?« in »Kaj si storil?«.
- **DayStrip:** dnevne kontrole kot časovno urejeni listki na letvi, vsak s časom in ikono stanja (naslov in beseda za bralnike zaslona in ob kazalcu), ter »Opravljenih 5 od 9 kontrol«. Na telefonu se vodoravno pomika.
- **EmptyState:** ikona, namen seznama in eno dejanje za njegovo zapolnitev.

Komponente lupine: gumbi 48 px (glavni 56 px), vnosi 48 px z robom 1,5 px, obroba fokusa 3 px petrolejska (signalno rumena na letvi in temnih vrsticah), tabele s krepko glavo 15 px nad temno črto in vrsticami 48 px, plošče z desne, podnavigacija nastavitev kot zavihki 48 px s petrolejsko podčrtavo.

**PDF:** `src/server/pdf/brand.ts` preslika žetone za pdfkit (Atkinson Hyperlegible Next, z nadomestno Source Sans 3 za znake zunaj podmnožice latinice) in vektorsko izriše znak. `src/server/pdf/record.ts` izriše evidenco za inšpektorja: znak, naslov in obdobje levo, obrat desno, urejeno tabelo (krepka glava nad črto, tanke črte med vrsticami, glava na vsaki strani, označene vrstice rdeče) in »Stran x od y«.

## Priporočila in prepovedi

- Na vsakem zaslonu uporabi en BigAction na dosegu palca (na telefonu na dnu obrazca).
- Ob vsaki temperaturi pokaži enoto in omejitev, z besedami in barvo.
- Opravljene kontrole naj ostanejo vidne z žigom; zapis ne sme tiho izginiti.
- Rdeče ne uporabljaj za nič razen odstopanj in napak, petrolejske pa ne za stanje.
- Ne dodajaj senc, prelivov, stekla ali zaobljenih kartic; edina globina je papir na ploščicah.
- Kot ikone ne uporabljaj emojijev ali znakov Unicode; uporabi ikone lucide z debelino 2 do 2,5.
- Vsak nov barvni žeton potrebuje svetlo in temno vrednost; pred izdajo preveri obe temi.
- Ne zapisuj fiksnih barv ali pisav zunaj `src/web/styles/tokens.css` (izjema je preslikava PDF v `src/server/pdf/brand.ts`, ker strežnik ne bere CSS).
- Ne animiraj ničesar razen potrditvenega žiga in prihoda plošče.
