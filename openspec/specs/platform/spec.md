# platform Specification

## Purpose
Lupina aplikacije na javnem API, nemški vmesnik s tikanjem, dostopnost, navigacija in pregled, opravila, predstavitveni način, delovanje (ena slika Docker, migracije ob zagonu, preverjanje zdravja, prepoved indeksiranja), upravljano gostovanje in prijava prek ponudnika identitete organizacije.

## Requirements
### Requirement: Lupina aplikacije na javnem API
Sistem MORA (SHALL) ponuditi eno spletno aplikacijo, zgrajeno na javnem REST API, z letvijo za navigacijo, ukazno paleto in odjavo.

#### Scenario: Vmesnik uporablja API
- **WHEN** se v vmesniku izvede dejanje
- **THEN** se izvede prek dokumentirane končne točke `/api/v1` in ni zasebne točke samo za vmesnik

### Requirement: Nemški vmesnik s tikanjem
Sistem MORA (SHALL) ponuditi nemščino in uporabnika v vseh besedilih vmesnika, e-pošti in sistemskih sporočilih tikati z neformalnim »Du«.

#### Scenario: Neformalno nagovarjanje
- **WHEN** uporabnik odpre kateri koli zaslon ali prejme sistemsko e-pošto
- **THEN** ga besedilo nagovarja z »Du« in nikoli z »Sie«

### Requirement: Dostopnost po WCAG 2.2 AA
Sistem MORA (SHALL) v vmesniku in na prijavnih straneh izpolnjevati WCAG 2.2 AA: vsako dejanje je dostopno s tipkovnico, fokus je viden in nezakrit, kontrast besedila vsaj 4,5 : 1, tekoče besedilo vsaj 14 px, napake obrazcev so naznanjene bralnikom zaslona, cilji pa merijo vsaj 24 × 24 px; CI MORA na vsaki poti izvesti samodejna preverjanja axe-core in ob vsaki resni kršitvi pasti.

#### Scenario: Preverjanje dostopnosti v CI
- **WHEN** ima pot resno kršitev axe-core
- **THEN** cevovod CI ne uspe

### Requirement: Vrstica opravil v ozadju
Sistem MORA (SHALL) prikazati uporabnikova tekoča in končana opravila v ozadju s stanjem (`queued`, `running`, `done`, `failed`) in povezavo do rezultata ter stanje posodabljati s poizvedovanjem; neuspešna opravila MORAJO prikazati napako v razumljivi nemščini.

#### Scenario: Neuspešno opravilo
- **WHEN** izvozno opravilo ne uspe
- **THEN** vmesnik pokaže stanje `failed` in nemško sporočilo o napaki

### Requirement: Predstavitveni način
Sistem MORA (SHALL) ob `DEMO_MODE=true` ponuditi predstavitveno organizacijo z izmišljenimi osebami, opravili in dokumenti (`npm run seed:demo`), zavrniti nalaganje v namestitev z resničnimi podatki, na vsaki strani pokazati pasico o predstavitvenih podatkih, odjavljenim obiskovalcem ponuditi predstavitveni račun in predstavitev vsakih `DEMO_RESET_HOURS` ur ponastaviti v začetno stanje.

#### Scenario: Predstavitev zavrnjena ob resničnih podatkih
- **WHEN** upravljavec zažene ustvarjanje predstavitvenih podatkov v namestitvi z resničnimi podatki
- **THEN** se ukaz prekine brez spreminjanja podatkov

#### Scenario: Predstavitveni račun
- **WHEN** odjavljeni obiskovalec odpre predstavitveno namestitev
- **THEN** vidi predstavitveni dostop in obvestilo o redni ponastavitvi

#### Scenario: Ponastavitev javne predstavitve
- **WHEN** teče načrtovana ponastavitev
- **THEN** se zavržejo vse spremembe obiskovalcev, zahteve pa do obnove začetnega stanja čakajo z odgovorom 503

### Requirement: Poslovni časovni pas
Sistem MORA (SHALL) vsako pravilo, odvisno od datuma (zapadlosti, roki izbrisa), ovrednotiti v časovnem pasu organizacije, privzeto `Europe/Berlin`, nikoli po strežniški uri UTC.

#### Scenario: Prehod čez polnoč
- **WHEN** se preverjanje izvede 31. decembra ob 23:30 UTC, ko je v Europe/Berlin že 1. januar
- **THEN** za današnji dan upošteva 1. januar

### Requirement: Lastno gostovanje z eno sliko
Sistem MORA (SHALL) delovati kot ena slika Docker, ki pred sprejemanjem zahtev ob zagonu izvede čakajoče migracije in na `GET /api/v1/health` odgovori z 200, ko je baza dosegljiva. `deploy/compose.yml` MORA zagnati aplikacijo, bazo in Caddy; z `deploy/compose.external.yml` aplikacija deluje brez Caddy za obstoječim posrednikom.

#### Scenario: Prvi zagon
- **WHEN** slika kaže na prazno bazo in se zažene
- **THEN** ustvari shemo in preverjanje zdravja nato odgovori z 200

#### Scenario: Preverjanje zdravja za Coolify
- **WHEN** orkestrator pokliče `GET /api/v1/health`
- **THEN** aplikacija brez prijave odgovori z 200 in `{"ok":true}`

### Requirement: Brez funkcij v interesu ponudnika
Sistem NE SME (SHALL NOT) vključevati analitike izdelka, snemanja sej, poročanja napak ponudniku, CAPTCHA tretjih oseb, novic ponudnika, glasovanja o funkcijah, licenčnih ali mestnih omejitev ter zunanje naloženih pisav in skript.

#### Scenario: Brez zahtev tretjim osebam
- **WHEN** brskalnik s privzetimi nastavitvami naloži katero koli stran
- **THEN** nobena zahteva ne zapusti izvora namestitve

### Requirement: Ukazna paleta
Sistem MORA (SHALL) na vsaki skrbniški strani s Ctrl+K (Cmd+K v macOS) odpreti ukazno paleto z vsemi navigacijskimi cilji in globalnimi dejanji, filtriranjem med tipkanjem in izvedbo označenega vnosa z Enter; moduli MORAJO imeti možnost dodati rezultate iskanja, na primer osebe.

#### Scenario: Skok s tipkovnico
- **WHEN** prijavljeni uporabnik pritisne Ctrl+K, vtipka »einst« in pritisne Enter
- **THEN** se brez miške odpre stran nastavitev

### Requirement: Stranske plošče in urejanje na mestu namesto zloženih pogovornih oken
Sistem MORA (SHALL) posamezne vrednosti urejati neposredno na mestu (klik ali Enter za urejanje, Enter za shranjevanje, Escape za preklic), podrobnosti zapisa pa odpreti v stranski plošči nad trenutnim seznamom; NE SME odpirati pogovornega okna iz drugega pogovornega okna.

#### Scenario: Preimenovanje na mestu
- **WHEN** skrbnik v nastavitvah klikne ime organizacije, vnese novo ime in pritisne Enter
- **THEN** se ime shrani prek API, stranska letev pokaže novo ime in sprememba je v revizijskem dnevniku

### Requirement: Varnost javne predstavitve
Sistem MORA (SHALL) v predstavitvenem načinu zavrniti spremembe računov, vlog, ključev API, nalaganje datotek in nastavitve poštnega strežnika ter NE SME dostaviti e-pošte zunaj strežnika.

#### Scenario: Obiskovalec poskuša izključiti druge
- **WHEN** obiskovalec javne predstavitve poskusi ustvariti uporabnika ali ključ API
- **THEN** je zahteva zavrnjena z obvestilom, da je to v predstavitvi blokirano

### Requirement: Dolgotrajni postopki se izvajajo kot opravila
Sistem MORA (SHALL) dolgotrajne postopke (začenši s celotnim izvozom) izvajati kot opravila v ozadju, ki se takoj vrnejo, poročajo o napredku, preživijo zaprt zavihek in delujejo s trenutnimi dovoljenji uporabnika, ki jih je zagnal.

#### Scenario: Izvoz kot opravilo
- **WHEN** skrbnik zažene celotni izvoz
- **THEN** API vrne 202 in opravilo v vrsti, delavec ustvari izvoz, opravilo pa se zaključi z datoteko izvoza

#### Scenario: Dovoljenje odvzeto pred opravilom
- **WHEN** je uporabniku, ki je zagnal opravilo, pred prevzemom delavca odvzeta skrbniška vloga
- **THEN** opravilo ne uspe s sporočilom o manjkajočem dovoljenju in izvoz ne nastane

#### Scenario: Eno za drugim
- **WHEN** opravilo celotnega izvoza čaka ali teče in se zažene drugo
- **THEN** je druga zahteva zavrnjena s 409

### Requirement: Dostopnost se preverja v CI
Sistem MORA (SHALL) povzročiti neuspeh CI, če axe-core na skrbniški poti, prijavnih straneh ali odprti stranski plošči zazna resno ali kritično kršitev WCAG 2.2 A/AA.

#### Scenario: Zaznana regresija
- **WHEN** sprememba na skrbniški poti uvede besedilo s kontrastom pod 4,5 : 1
- **THEN** test dostopnosti E2E ne uspe in navede pot ter element

### Requirement: Testna zbirka napadov na dovoljenja v CI
Sistem MORA (SHALL) v CI izvesti test, ki vsako pot API pokliče z omejenimi vlogami in ID-ji drugih organizacij ter ne uspe, če odgovor vsebuje omejeno polje ali uspe nedovoljeni zapis.

#### Scenario: Nova pot brez preverjanja obsega
- **WHEN** nova pot brez preverjanja dovoljenj vrne osebne podatke
- **THEN** test napadov ne uspe in navede pot

### Requirement: Napačen podatkovni ključ ustavi strežnik
Sistem MORA (SHALL) zavrniti zagon, če DATA_KEY ni enak ključu, s katerim se je baza prvič zagnala.

#### Scenario: Obnova na novem strežniku z novim ključem
- **WHEN** se varnostna kopija obnovi na strežniku, katerega deploy/.env vsebuje nov DATA_KEY
- **THEN** se aplikacija ne zažene in sporoči, da DATA_KEY ne ustreza bazi

### Requirement: Upravljano gostovanje
Pri vklopljenem upravljanem gostovanju (`MULTI_TENANT=true`) MORA (SHALL) sistem organizacije ustvarjati samo prek API upravljavca, vsako ponuditi na lastnem gostiteljskem imenu ter njene podatke in prijave omejiti nanjo.

#### Scenario: Račun na naslovu druge organizacije
- **WHEN** se skrbnik organizacije A prijavi na gostiteljskem imenu organizacije B
- **THEN** prijava ne uspe

### Requirement: Prijava prek ponudnika identitete organizacije
Sistem MORA (SHALL) prek ponudnika OIDC organizacije prijaviti samo obstoječe aktivne račune, povezane s potrjenim e-poštnim naslovom, in pri računih z drugim faktorjem tega še vedno zahtevati.

#### Scenario: Neznani naslov
- **WHEN** ponudnik potrdi naslov brez računa v organizaciji
- **THEN** seja ne nastane in prijavna stran pojasni razlog

#### Scenario: Račun z drugim faktorjem
- **WHEN** se račun s TOTP prijavi prek ponudnika
- **THEN** se prijava nadaljuje s korakom za kodo

### Requirement: Brisanje organizacije v upravljani namestitvi
Sistem MORA (SHALL) upravljavcu dovoliti izbris organizacije z vsemi podatki šele po potrditvi njenega gostiteljskega imena in MORA podatke drugih organizacij pustiti nespremenjene.

#### Scenario: Organizacija zapusti namestitev
- **WHEN** upravljavec izbriše organizacijo s potrjenim gostiteljskim imenom
- **THEN** ne ostane nobena njena vrstica, podatki in dnevnik drugih organizacij ostanejo nespremenjeni in na njenem gostitelju se nihče več ne prijavi

#### Scenario: Napačna potrditev
- **WHEN** potrditev ne ustreza gostiteljskemu imenu organizacije
- **THEN** se nič ne izbriše

### Requirement: Delovanje za obstoječim povratnim posrednikom
Sistem MORA (SHALL) z `deploy/compose.external.yml` ne zagnati priloženega Caddyja in aplikacijo ponuditi prek HTTP na `APP_BIND_ADDRESS:APP_PORT` (privzeto `127.0.0.1:3400`). `X-Forwarded-For` MORA sprejemati samo z naslovov v `TRUST_PROXY`.

#### Scenario: Posredovani naslov tujega pošiljatelja
- **WHEN** zahteva vsebuje `X-Forwarded-For` z naslova zunaj `TRUST_PROXY`
- **THEN** omejevanje hitrosti in revizija uporabita dejanski naslov pošiljatelja

### Requirement: Združena navigacija s številom odprtih opravil
Sistem MORA (SHALL) v letvi pokazati pregled in opravila, nato skupino »Upravljanje« (osebe, komunikacija, dokumenti) in nastavitve na dnu; izdelek dopolni svoje module. Vnosi z odprtim delom MORAJO na desnem robu pokazati število. Števila MORAJO prihajati iz `GET /api/v1/overview/counts`, ki za module brez pravice branja vrne `null`.

#### Scenario: Števila sledijo dovoljenjem
- **WHEN** račun brez pravice do oseb naloži števila
- **THEN** so števila oseb `null`, vnos Osebe pa manjka v letvi

### Requirement: Spodnja vrstica na telefonih
Sistem MORA (SHALL) pod 861 px namesto stranske letve pokazati spodnjo vrstico s pregledom, osebami in možnostjo Več; Več odpre ploščo z vsemi preostalimi vnosi, tako da ostanejo dosegljive vse poti letve.

#### Scenario: Dokumenti na telefonu
- **WHEN** se oseba na zaslonu širine 390 px dotakne »Več«
- **THEN** plošča med drugim navede opravila, komunikacijo, dokumente in nastavitve

### Requirement: Pregled kot seznam odprtega dela
Sistem MORA (SHALL) pregled začeti z »Zdaj na vrsti«: za vsako vrsto odprtega dela vrstica s tem, kaj čaka, zakaj in povezavo do mesta za izvedbo (v osnovi lastna odprta opravila in preostali koraki nastavitve). Če nič ne čaka, MORA seznam to povedati.

#### Scenario: Nastavitev odprta
- **WHEN** prvi skrbnik takoj po začetni nastavitvi odpre pregled
- **THEN** je prikazana »Nastavitev« z »Nastavi drugi faktor« kot naslednjim korakom

### Requirement: Zložljiva letev in polna širina strani
Sistem MORA (SHALL) skrbniške strani prikazati po celotni širini ob letvi. Na zaslonih od 861 px se MORA (SHALL) letev zložiti v orodno vrstico ikon in ponovno razširiti. Izbira se MORA (SHALL) shraniti v napravi. Ko je letev zložena, MORAJO (SHALL) vsi vnosi ostati dosegljivi po imenu, števila odprtega dela pa vidna.

#### Scenario: Zlaganje letve
- **WHEN** oseba na računalniku izbere »Zloži meni«
- **THEN** letev pokaže samo ikone, delovno območje pa se razširi

#### Scenario: Izbira se ohrani
- **WHEN** oseba zloži letev in znova naloži stran
- **THEN** letev ostane zložena

#### Scenario: Telefon
- **WHEN** je zaslon ožji od 861 px
- **THEN** sistem ne glede na izbiro namesto stranske letve pokaže spodnjo vrstico

### Requirement: Nastavitve iz deploy/.env dosežejo aplikacijo
Sistem MORA (SHALL) vsako neobvezno strežniško nastavitev iz `deploy/.env` (`RATE_LIMIT_PER_MINUTE`, `MAIL_PER_MINUTE_MAX`, `MULTI_TENANT`, `OPERATOR_TOKEN`, `DEMO_MODE`, `DEMO_RESET_HOURS`, `WEBHOOKS_ALLOW_PRIVATE`, `ALLOW_INDEXING`, `OIDC_*`) prek `deploy/compose.yml` predati aplikaciji; brez vnosa uporabi strežniško privzeto vrednost.

#### Scenario: Nastavitev ni določena
- **WHEN** `deploy/.env` ne vsebuje `MAIL_PER_MINUTE_MAX`
- **THEN** velja privzeto 60 e-sporočil na minuto na organizacijo

### Requirement: Brez indeksiranja brez dovoljenja
Sistem MORA (SHALL) vsak odgovor poslati z `X-Robots-Tag: noindex, nofollow` in v vsako stran HTML dodati `<meta name="robots" content="noindex, nofollow">`, dokler `ALLOW_INDEXING` ni `true`.

#### Scenario: Privzeto
- **WHEN** iskalnik zahteva stran namestitve brez `ALLOW_INDEXING`
- **THEN** odgovor in stran vsebujeta noindex

#### Scenario: Dovoljeno
- **WHEN** je nastavljen `ALLOW_INDEXING=true`
- **THEN** glava in metapodatek manjkata

### Requirement: Ustvarjanje računov iz okolja
Sistem MORA (SHALL) z `npm run seed:accounts` iz `ADMIN_EMAIL`/`ADMIN_PASSWORD` in neobvezno `TEST_EMAIL`/`TEST_PASSWORD` ustvariti skrbnika in testni račun (vloga sodelavca) ter zaključiti nastavitev. Ukaz MORA biti idempotenten, obstoječe račune in gesla pustiti nespremenjene ter gesel NE SME izpisati.

#### Scenario: Drugi zagon
- **WHEN** se ukaz drugič zažene z istimi vrednostmi
- **THEN** oba računa označi za nespremenjena in ničesar ne ustvari

#### Scenario: Prazna namestitev
- **WHEN** se ukaz zažene na prazni bazi
- **THEN** obstajajo organizacija, skrbnik in testni račun, začetna nastavitev pa je zaključena
