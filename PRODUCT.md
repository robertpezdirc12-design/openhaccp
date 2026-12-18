# Izdelek

<!-- impeccable:product-schema 1 -->

Spodnja dejstva izhajajo iz pisnih zahtev lastnika izdelka; intervju v živo ni bil mogoč in nobeno dejstvo ni izmišljeno.

## Platforma

Splet.

## Uporabniki

- **Kuhinjsko osebje** (glavni, najpogostejši uporabniki): na telefonu ali stenski tablici hitro vnese kontrolo z mokrimi, mastnimi ali orokavičenimi rokami pod močno kuhinjsko svetlobo, pogosto z omejenim znanjem nemščine. Kontrola mora biti opravljena v nekaj sekundah z velikimi cilji za dotik.
- **Lastnik ali vodja kuhinje:** po delu za mizo ali na telefonu pripravi sezname in urnike, preveri zamude, obravnava odstopanja in izvozi evidenco.
- **Živilski inšpektor:** se ne prijavlja; bere izvoženi PDF, ki mora biti urejen in uraden.

Obrati: restavracije, okrepčevalnice, kavarne, pekarne, mesnice, ponudniki prehrane, menze, vrtčevske in šolske kuhinje ter kmetijske trgovine v Nemčiji.

## Namen izdelka

OpenHACCP je odprtokodna spletna aplikacija za dokumentiranje lastnih kontrol HACCP v majhnih živilskih obratih. Osebje beleži temperature hlajenja in sredice, prejem blaga, čiščenje, škodljivce, olje za cvrtje in higienska usposabljanja. Uspeh pomeni pravočasno evidentiranje vseh zapadlih kontrol, ukrep pri vsakem odstopanju in urejen PDF za inšpektorja brez iskanja po papirnatih mapah.

## Umestitev

Odprta koda (AGPL-3.0), možnost lastnega gostovanja, nemška pravna podlaga in zasnova za delo v kuhinji, ne le v pisarni. Plačljivi tekmeci delujejo kot splošni kontrolni seznami SaaS; OpenHACCP naj bo pripomoček, ki ga je kuhinja ponosna obesiti na steno: miren, natančen in zaupanja vreden, ne korporativen ali igriv.

## Okolje uporabe

- Stenska tablica (768 px, pokončno ali ležeče) ob hladilnici ali izdaji; telefon (390 px, ena roka); namizni računalnik lastnika (1280 px).
- Močna svetloba, para in rokavice. Svetla tema za kuhinjo, temna po zaprtju; aplikacija sledi napravi in omogoča nastavitev po napravah.
- Rezultat: PDF za inšpektorja (obstoječi izrisovalnik v `src/server/pdf`).

## Zmožnosti in omejitve

- Osnova OpenApp: Node 24, Fastify, React 19, Vite, CSS z žetoni. Identiteta izdelka je le v `src/shared/brand.ts` in `src/web/styles/tokens.css`.
- Vmesnik podpira več jezikov in uporabnika tika.
- Cilji za dotik najmanj 48 px, glavna dejanja najmanj 56 px.
- Kontrast povsod WCAG AA, pri vnosu in branju temperatur AAA.
- Stanja (odstopanje, zamujeno, odprto, opravljeno) nikoli niso označena le z barvo: uporabimo ikono in besedo.
- Tabelarične številke; temperatura vedno z enoto in omejitvijo.
- Pisave lokalno iz paketov @fontsource, brez zunanjih zahtev in novih knjižnic razen pisav.
- Gibanje samo za funkcionalno potrditev, ob upoštevanju `prefers-reduced-motion`.
- Ob nastanku dokumenta je bila izdelava modula kontrol (podatkovni model in urniki) načrtovana pozneje na osnovi gradnikov vmesnika.

## Identiteta

- Ime OpenHACCP in lastna identiteta, ne slog, barve ali logotip KI Katapult.
- Pošiljatelj `OpenHACCP <noreply@example.org>`, osnova težav `https://haccp.saas-killer.de/problems/`, izvorna koda `https://github.com/krautdawg/openhaccp`.

## Razpoložljivi dokazi

Ni strank, priporočil, statistik ali certifikatov. Ne izmišljaj si jih. Izdelek ne trdi, da zagotavlja skladnost z zakonodajo; pomaga pri dokumentiranju.

## Načela izdelka

1. Kontrola je na prvem mestu: osebje jo opravi v nekaj sekundah, z eno roko in brez navodil.
2. Natančnost pred prijaznostjo: številke, enote, omejitve in časi so vidni in nedvoumni.
3. Odstopanje ni nikoli skrito: zabeležena sta težava in ukrep.
4. Evidenca je primerna za inšpektorja: urejena, popolna in primerna za tisk.
5. Mirnost: brez igrifikacije in rdečih alarmnih zaslonov, kadar ni resnične težave.

## Dostopnost in vključevanje

Osnova je WCAG 2.1 AA, pri temperaturah AAA. Veliki cilji za rokavice, kratko in preprosto besedilo, ikona in beseda za vsako stanje ter spoštovanje nastavitve zmanjšanega gibanja.
