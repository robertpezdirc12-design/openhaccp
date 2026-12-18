---
version: 1
slug: "src-web-components-shell-tsx"
primary_target: "src/web/components/Shell.tsx"
related_targets: ["src/web/components/kit","src/web/pages/Design.tsx"]
---

# Opis površine: lupina OpenHACCP, gradniki in referenca /design

Obseg: lupina aplikacije (letev, zavihki, glava strani, prijava in nastavitev, pregled, plošče, obrazci, tabele, gumbi in prazna stanja), gradniki v `src/web/components/kit/` in referenčna stran `/design`.
Način: delovanje.
Občinstvo: kuhinjsko osebje na telefonu ali stenski tablici (rokavice, močna svetloba, omejeno znanje nemščine), lastnik po zaprtju za mizo in inšpektor prek PDF.
Naloga: v nekaj sekundah evidentirati zapadlo kontrolo, videti zamude in vnesti odstopanja z ukrepi.
Omejitve: glej `PRODUCT.md` (cilji 48/56 px, povsod AA, pri temperaturah AAA, ikona in beseda za stanje, tabelarične številke, lokalne pisave, zmanjšano gibanje).
Odprte odločitve ob nastanku: temna tema izpuščena; modul kontrol se izdela pozneje.
Odločitveni krog: nenadzorovan postopek brez kanala za odgovore; nadrejena navodila so prepovedovala vprašanja. Dodeljena smer je bila izdelana brez odločitvene strani.

## Dogovor o smeri

THESIS: Današnje kontrole visijo kot naročila na kuhinjski letvi (Bonschiene): po en listek za vsako zapadlo kontrolo, časovno urejeni od leve proti desni, ob zaključku odtrgani. Smer zavrača običajno sivo aplikacijo SaaS za kontrolne sezname z modro stransko vrstico in zelenimi kljukicami.

OWN-WORLD: Globoka petrolejska letev (jeklena letev listkov, obarvana v barvo hladne verige), hladno sivo ozadje ploščic, topel bel papir, skoraj črno termično črnilo, termično rdeča samo za odstopanja (druga barva dvobarvnega kuhinjskega tiskalnika za pomembne stvari), jantarna za zamudo in zelena za urejeno. Ožja Archivo za čase in naslove kot na glavi listka; Atkinson Hyperlegible Next za vse oznake in številke. Listki imajo perforiran spodnji rob in temno pritrdilno črto; nič drugega ni okrašeno.

STORY: Osebje odpre aplikacijo in vidi letev: kaj zapade zdaj, kaj je zamujeno in kaj opravljeno. Dotakne se listka, na številčnici vnese temperaturo v veliko polje z enoto, omejitvijo in besednim stanjem, se podpiše z začetnicami in zaključi. Lastnik vidi isto letev in odstopanja ter ukrepa.

FIRST VIEWPORT: Telefon: petrolejska zgornja vrstica z imenom obrata, dnevna letev (DayStrip) čez celotno širino pod glavo, nato zloženi listki in spodnja vrstica zavihkov s cilji 56 px. Računalnik: leva petrolejska navigacijska letev, glava z datumom in številom čakajočih nalog, dnevna letev na vrhu vsebine, prilagodljiva mreža listkov in stranski stolpec evidence (današnje stanje).

FORM: Letev za naročila (Bonschiene), četrto mesto na seznamu izhodišč. seed:19ef8b13fd8a51c2

FINISH: »Brez pregleda in dokumentacije delo ni končano; ta gradnja se zaključi s končnim pregledom, odločitvijo, DESIGN.md in navedenim izvorom vsake objavljene rastrske slike.«
