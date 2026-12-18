# auth Specification

## Purpose
Prijava računov organizacije: geslo, seje, drugi faktor (TOTP ali dostopni ključ), ponovna potrditev kritičnih dejanj, povabila, pozabljeno geslo in začetna nastavitev.

## Requirements
### Requirement: Prijava z geslom
Sistem MORA (SHALL) sprejemati gesla z 12 do 128 znaki, jih shranjevati kot zgoščene vrednosti Argon2id in zavrniti vsako geslo s priloženega seznama razkritih gesel; spletno preverjanje s k-anonimnostjo MORA biti neobvezno in privzeto izklopljeno.

#### Scenario: Kratko geslo je zavrnjeno
- **WHEN** uporabnik nastavi geslo z 11 znaki
- **THEN** ga sistem zavrne s sporočilom o najmanj 12 znakih

#### Scenario: Razkrito geslo je zavrnjeno
- **WHEN** uporabnik nastavi geslo s priloženega seznama razkritih gesel
- **THEN** ga sistem zavrne in zahteva drugo

### Requirement: Prijava brez kode organizacije
Sistem MORA (SHALL) uporabnike prijavljati samo z e-pošto in poverilnicami ter NE SME zahtevati kode organizacije.

#### Scenario: Preprost prijavni obrazec
- **WHEN** uporabnik odpre prijavno stran
- **THEN** obrazec zahteva samo e-pošto in geslo (ali enkratno kodo), ne kode organizacije

### Requirement: Drugi faktor za skrbnike in zaščitene module
Sistem MORA (SHALL) skrbnike in račune s pravico pisanja modula v `MFA_MODULES` pozvati k nastavitvi drugega faktorja (TOTP ali dostopni ključ); zapisovalna dejanja takega modula se MORAJO pri vsaki zahtevi zavrniti brez nastavljenega faktorja, kritična dejanja brez njega niso mogoča, začetna nastavitev pa MORA izdati deset zgoščenih enkratnih obnovitvenih kod. V osnovi je `MFA_MODULES` prazen; izdelek doda občutljive module.

#### Scenario: Zaščiteni modul brez drugega faktorja
- **WHEN** izdelek doda modul v `MFA_MODULES` in uporabnik s pravico pisanja nima nastavljenega drugega faktorja
- **THEN** so zapisovalna dejanja modula zavrnjena s 403 do nastavitve faktorja

#### Scenario: TOTP preverjen pri prijavi
- **WHEN** uporabnik z nastavljenim TOTP vnese pravilno geslo
- **THEN** se seja ustvari šele po veljavni kodi TOTP ali obnovitveni kodi

#### Scenario: Obnovitvena koda je enkratna
- **WHEN** je obnovitvena koda enkrat uporabljena
- **THEN** ponovna uporaba ne uspe

#### Scenario: Dostopni ključ izpolni zahtevo
- **WHEN** ima uporabnik nastavljen samo dostopni ključ in ne TOTP
- **THEN** se drugi faktor šteje za nastavljenega

#### Scenario: Prijava prek računa organizacije z dostopnim ključem kot edinim faktorjem
- **WHEN** se račun, katerega edini drugi faktor je dostopni ključ, prijavi prek računa organizacije (OIDC)
- **THEN** se seja ustvari šele po drugem faktorju, enako kot po geslu

### Requirement: Ponovna potrditev drugega faktorja za kritična dejanja
Sistem MORA (SHALL) pred ustvarjanjem, vabljenjem ali spreminjanjem računov, ponastavitvijo faktorja, ustvarjanjem, spreminjanjem ali brisanjem vlog, ustvarjanjem ključev API, spreminjanjem prijave prek ponudnika identitete ali celotnim izvozom zahtevati potrditev drugega faktorja (sveža koda TOTP, dostopni ključ ali obnovitvena koda) iz zadnjih 10 minut. Brez nastavljenega faktorja ta dejanja niso mogoča.

#### Scenario: Zastareli drugi faktor
- **WHEN** skrbnik, katerega zadnje preverjanje TOTP je bilo pred 25 minutami, spremeni vlogo
- **THEN** sistem pred spremembo zahteva svežo kodo

#### Scenario: Ponovna potrditev z dostopnim ključem
- **WHEN** uporabnik kritično dejanje potrdi z dostopnim ključem
- **THEN** se drugi faktor šteje kot sveže potrjen in dejanje se izvede

### Requirement: Omejevanje hitrosti in zaklep
Sistem MORA (SHALL) omejevati hitrost avtentikacijskih točk po računu in IP ter po 5 neuspehih uporabiti postopni zaklep brez CAPTCHA tretjih oseb. Odgovor o omejitvi MORA v sekundah ali minutah navesti čakalni čas.

#### Scenario: Postopna zakasnitev
- **WHEN** ima račun 5 zaporednih neuspelih prijav
- **THEN** se nadaljnji poskusi zakasnijo z naraščajočim čakanjem

### Requirement: Seje
Sistem MORA (SHALL) hraniti seje v bazi, našteti aktivne seje uporabnika z možnostjo »Odjavi druge seje« in končati seje po 8 urah nedejavnosti; piškotki seje MORAJO biti `HttpOnly`, `Secure` in `SameSite=Lax`, z zaščito CSRF pri zahtevah, ki spreminjajo stanje.

#### Scenario: Časovna omejitev nedejavnosti
- **WHEN** seja miruje več kot 8 ur
- **THEN** naslednja zahteva zahteva ponovno prijavo

#### Scenario: Odjava drugod
- **WHEN** uporabnik izbere »Odjavi druge seje«
- **THEN** vse druge njegove seje takoj postanejo neveljavne

### Requirement: Povabila
Sistem MORA (SHALL) nove račune po e-pošti povabiti z enkratnim povabilom, prek katerega oseba nastavi geslo; povabila MORAJO poteči in jih je mogoče ponovno poslati.

#### Scenario: Povabilo računa
- **WHEN** skrbnik ustvari račun
- **THEN** oseba prejme e-pošto s povezavo za nastavitev gesla in prijavo

#### Scenario: Uporabljeno povabilo
- **WHEN** se že uporabljena povezava ponovno odpre
- **THEN** jo sistem zavrne in ponudi običajno prijavo

### Requirement: Avtentikacijski dogodki se revidirajo
Sistem MORA (SHALL) v revizijski dnevnik zapisati prijave, odjave, neuspele prijave, zaklepe, nastavitev drugega faktorja (TOTP in dostopni ključ), odstranitev dostopnega ključa in uporabo obnovitvenih kod.

#### Scenario: Neuspela prijava je zabeležena
- **WHEN** prijava ne uspe
- **THEN** revizijski dogodek zabeleži račun, zgoščeni IP in čas, brez poskušenega gesla

#### Scenario: Nastavitev dostopnega ključa je zabeležena
- **WHEN** uporabnik registrira ali odstrani dostopni ključ
- **THEN** revizijski dogodek zabeleži račun in čas

### Requirement: Začetna nastavitev
Sistem MORA (SHALL) prvemu obiskovalcu prazne namestitve omogočiti, da v enem koraku ustvari organizacijo (ime) in prvi skrbniški račun (ime, e-pošta, geslo z vsaj 12 znaki), ga prijaviti in zavrniti nadaljnje nastavitve, ko organizacija obstaja.

#### Scenario: Nastavitev ustvari organizacijo in skrbnika
- **WHEN** obiskovalec odda nastavitveni obrazec na prazni namestitvi
- **THEN** obstajata organizacija in aktivni skrbniški račun, obiskovalec je prijavljen in zabeleži se `organization.setup`

#### Scenario: Nastavitev samo enkrat
- **WHEN** nekdo pokliče nastavitveno točko, ko organizacija že obstaja
- **THEN** API odgovori s 409 in dokumentom o napaki, nič pa se ne ustvari

### Requirement: Zaščita pred ponovno uporabo TOTP
Sistem MORA (SHALL) vsak časovni korak TOTP sprejeti največ enkrat na uporabnika, da opazovane kode ni mogoče ponovno uporabiti.

#### Scenario: Ista koda dvakrat
- **WHEN** je bila koda uporabljena za prijavo in je ponovno vnesena znotraj svojih 30 sekund
- **THEN** je drugi poskus zavrnjen

### Requirement: Skrbniška ponastavitev drugega faktorja
Sistem MORA (SHALL) skrbniku s ponovno potrditvijo omogočiti ponastavitev drugega faktorja drugega uporabnika, končati njegove seje in zapisati revizijski dogodek; uporabnik lastni faktor ponastavi prek nastavitve.

#### Scenario: Izgubljeni telefon
- **WHEN** skrbnik ponastavi drugi faktor zaposlene, ki je izgubila telefon
- **THEN** se njene seje končajo in naslednja prijava zahteva ponovno nastavitev TOTP

### Requirement: MFA ponudnika identitete kot drugi faktor
Sistem MORA (SHALL) ob vklopu s strani obrata (privzeto izklopljeno) priznati prijavo OIDC kot drugi faktor, če žeton ID dokazuje MFA: `amr` vsebuje vrednost, ki jo obrat določi kot MFA (privzeto `mfa`), ali `acr` vsebuje določeno vrednost. Kombinacija drugih vrednosti `amr` NE SME veljati za MFA, ker `amr` navaja metode, ne števila faktorjev (RFC 8176). Taka seja MORA veljati za potrjeno z drugim faktorjem; zadnja potrditev je `auth_time` žetona. Za kritična dejanja MORA biti starejšo potrditev mogoče obnoviti s prijavo pri ponudniku (`prompt=login`, `max_age=0`), veljavno samo za isto osebo z dokazom MFA in časom prijave zadnjih petih minut. Brez dokaza MORA biti kot doslej zahtevan TOTP; prijave z geslom se ne spremenijo. Če strežnik začne z izklopljeno nastavitvijo, MORA izbrisati vse seje, ki so temeljile na dokazu ponudnika.

#### Scenario: Žeton dokazuje MFA
- **WHEN** je nastavitev vklopljena in se skrbnik brez TOTP prijavi prek OIDC z `amr` = `mfa`
- **THEN** dobi sejo, potrjeno z drugim faktorjem, brez koraka TOTP

#### Scenario: Brez dokaza
- **WHEN** žeton ID nima nastavljene vrednosti `amr` ali `acr`, na primer prijava SMS brez gesla z `amr` = `otp` in `sms`
- **THEN** sistem kot prej zahteva TOTP

#### Scenario: Zaupanje ob ponovnem zagonu izklopljeno
- **WHEN** se strežnik zažene z izklopljeno nastavitvijo in še obstajajo seje z dokazom ponudnika, tudi neuporabljene
- **THEN** jih izbriše, tako da ne veljajo niti po poznejšem vklopu

#### Scenario: Ponovna potrditev pri ponudniku
- **WHEN** je čas prijave take seje starejši od desetih minut in oseba izvede kritično dejanje
- **THEN** sistem zahteva novo prijavo pri ponudniku, prijava druge osebe ali zastareli `auth_time` pa ne potrdita dejanja

### Requirement: Prijava in drugi faktor z dostopnim ključem
Sistem MORA (SHALL) podpirati dostopne ključe (WebAuthn/FIDO2) kot drugi faktor: prijavljeni uporabniki MORAJO imeti možnost registracije, poimenovanja in odstranitve ključev; prijava brez gesla z dostopnim ključem MORA veljati kot potrjena z drugim faktorjem. Registracija in prijava MORATA zahtevati preverjanje uporabnika, izziv MORA biti kratkotrajen in enkraten, RP-ID in izvor pa MORATA biti preverjena glede na gostitelja zahteve.

#### Scenario: Registracija dostopnega ključa
- **WHEN** prijavljeni uporabnik brez drugega faktorja registrira dostopni ključ in potrdi z geslom
- **THEN** se javni ključ shrani, drugi faktor šteje za nastavljen in izda se deset obnovitvenih kod

#### Scenario: Prijava brez gesla
- **WHEN** uporabnik z registriranim ključem izbere »Prijava z dostopnim ključem« in opravi preverjanje uporabnika
- **THEN** se seja ustvari in potrdi z drugim faktorjem brez gesla ali kode TOTP

#### Scenario: Dostopni ključ kot drugi faktor po geslu
- **WHEN** uporabnik z drugim faktorjem vnese geslo in nato uporabi dostopni ključ namesto kode TOTP
- **THEN** se seja ustvari in potrdi z drugim faktorjem

#### Scenario: Zavrnjen potekel ali tuj izziv
- **WHEN** prispe odgovor dostopnega ključa s poteklim, že uporabljenim ali gostitelju neustreznim izzivom
- **THEN** sistem prijavo zavrne in ne ustvari seje

#### Scenario: Odstranitev zadnjega dostopnega ključa
- **WHEN** uporabnik odstrani svoj edini dostopni ključ in nima TOTP
- **THEN** drugi faktor računa ni več nastavljen, kritična dejanja pa so mogoča šele po novi nastavitvi

#### Scenario: Ponastavitev drugega faktorja računa
- **WHEN** upravljavec ponastavi drugi faktor računa, katerega edini faktor je dostopni ključ
- **THEN** se odstranijo tudi dostopni ključi računa, da ni vezan na izgubljeno napravo, oseba pa nastavi nov drugi faktor

### Requirement: Obnovitvene kode veljajo za vsak drugi faktor
Sistem MORA (SHALL) omogočiti uporabo obnovitvenih kod ne glede na vrsto drugega faktorja: račun, katerega edini drugi faktor je dostopni ključ, se MORA s kodo lahko prijaviti in potrditi kritična dejanja. Šestmestno kodo MORA zavrniti brez nastavljenega TOTP.

#### Scenario: Prijava z obnovitveno kodo brez TOTP
- **WHEN** račun z dostopnim ključem, vendar brez TOTP, po geslu vnese obnovitveno kodo
- **THEN** se seja ustvari in šteje kot potrjena z drugim faktorjem

#### Scenario: Šestmestna koda brez aplikacije za avtentikacijo
- **WHEN** isti račun vnese šestmestno kodo
- **THEN** je zavrnjena, ker TOTP ni nastavljen

#### Scenario: Potrditev kritičnega dejanja z obnovitveno kodo
- **WHEN** mora račun z dostopnim ključem, vendar brez TOTP, potrditi kritično dejanje in ključa nima pri sebi
- **THEN** obnovitvena koda velja kot sveža potrditev drugega faktorja

#### Scenario: Koda drugega računa
- **WHEN** je vnesena obnovitvena koda drugega računa
- **THEN** je zavrnjena

### Requirement: Pozabljeno geslo
Sistem MORA (SHALL) na prijavni strani ponuditi »Pozabljeno geslo?«. Na zahtevo z e-poštnim naslovom MORA odgovoriti enako, ne glede na obstoj računa. Za aktivni račun z geslom MORA poslati enkratno povezavo, veljavno 60 minut; shrani samo zgoščeno vrednost žetona. Na račun SME poslati največ eno povezavo v petih minutah, končna točka pa MORA omejevati hitrost po IP. S povezavo oseba nastavi novo geslo po istih pravilih kot pri nastavitvi in povabilu; nato se MORAJO končati vse seje računa, nova seja ne nastane, naslednja prijava pa še vedno zahteva drugi faktor, če je nastavljen. Prijava s starim geslom, ki še čaka na drugi faktor, MORA postati neveljavna. Zahteva in ponastavitev se MORATA revidirati.

#### Scenario: Neznani naslov
- **WHEN** nekdo zahteva povezavo za naslov brez računa
- **THEN** sistem odgovori enako kot za znani naslov in ničesar ne pošlje

#### Scenario: Geslo ponastavljeno
- **WHEN** skrbnik z drugim faktorjem po povezavi nastavi novo geslo
- **THEN** se vse njegove seje končajo, staro geslo ne velja več in prijava z novim zahteva kodo iz aplikacije

#### Scenario: Povezava enkratna in samo 60 minut
- **WHEN** se odpre uporabljena povezava ali povezava, starejša od 60 minut
- **THEN** jo sistem zavrne in ponudi zahtevo za novo

#### Scenario: Začeta prijava s starim geslom
- **WHEN** nekdo s starim geslom pride do zahteve za kodo, nato pa se geslo ponastavi
- **THEN** je koda za to prijavo zavrnjena in prijavo je treba začeti z novim geslom

### Requirement: Sprememba gesla
Sistem MORA (SHALL) prijavljenim osebam omogočiti spremembo gesla pod Nastavitve → Varnost z dosedanjim geslom; vse druge seje se MORAJO končati, sprememba pa MORA biti revidirana. Če je geslo medtem ponastavljeno ali seja končana, MORA biti sprememba zavrnjena. V javni predstavitvi MORATA biti sprememba in ponastavitev blokirani.

#### Scenario: Napačno dosedanje geslo
- **WHEN** nekdo pri spremembi vnese napačno dosedanje geslo
- **THEN** sistem spremembo zavrne z obvestilom ob polju

#### Scenario: Predstavitev
- **WHEN** nekdo v javni predstavitvi želi spremeniti geslo
- **THEN** sistem to zavrne s 403

### Requirement: Opozorilo o manjkajočem drugem faktorju
Sistem MORA (SHALL) na straneh z dejanji, ki zahtevajo ponovno potrditev drugega faktorja (računi, vloge, ključi API, celotni izvoz), osebi brez faktorja predhodno pokazati opozorilo s povezavo na Nastavitve → Varnost; zapisovalna dejanja pri računih in vlogah MORAJO biti do takrat blokirana. Koraki nastavitve pregleda MORAJO kot prvi korak navajati »Nastavi drugi faktor«, dokler ta manjka. Obvestilo po ustvarjanju računa MORA povedati, ali je bila povezava povabila poslana po e-pošti.

#### Scenario: Prvi skrbnik brez drugega faktorja
- **WHEN** skrbnik takoj po začetni nastavitvi odpre Nastavitve → Računi
- **THEN** je »Ustvari račun« blokirano, obvestilo povezuje na Nastavitve → Varnost in pregled navede »Nastavi drugi faktor« kot naslednji korak

#### Scenario: Povabilo poslano
- **WHEN** skrbnik ustvari račun in je e-pošta povabila poslana
- **THEN** obvestilo pove, da je povezava na poti, in jo enkrat pokaže za posredovanje, če e-pošta ne prispe
