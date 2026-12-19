# Kontrolni seznam: izoliran preizkus OpenHACCP za Windows

Ta seznam je za **ročno preverjanje na računalniku Windows x64**, ne pa zapis, da je bilo preverjanje že opravljeno. Uporabi testne podatke in namensko mapo. Ne uporabljaj pravih osebnih podatkov ali edine obstoječe kopije. Pred posegi na resnični namestitvi jo zavaruj in po potrebi poišči strokovno pomoč.

## Priprava

- [ ] Iz zaupanja vrednega vira prenesi isto različico `OpenHACCP.exe`, `OpenHACCP-kopije.cmd` in `OpenHACCP.exe.sha256` v isto mapo. Program še ni digitalno podpisan. Kontrolna vsota zazna naključno spremembo, **ne dokazuje izvora**, če sta program in vsota pridobljena z istega nezaupanja vrednega mesta.
- [ ] V PowerShellu v tej mapi zaženi `Get-FileHash .\OpenHACCP.exe -Algorithm SHA256` in rezultat primerjaj z vsebino `OpenHACCP.exe.sha256`. Če se ne ujemata, preizkusa ne nadaljuj.
- [ ] Zabeleži različico sistema Windows, vir in kontrolno vsoto EXE, datum, rezultat in morebitna splošna sporočila o napaki. Gesel, ključev, ZIP kopije, osebnih podatkov ali celotnega dnevnika ne pošiljaj za podporo brez varne obravnave.
- [ ] Zagotovi prostor na disku in prosti vrati 3400 in 55441. Zapri drugo namestitev OpenHACCP in počakaj na zaustavitev njene zbirke; ničesar ročno ne briši iz njene podatkovne mape.

## Nova testna namestitev

1. Odpri **ukazni poziv** v mapi z EXE. V istem oknu nastavi `set "LOCALAPPDATA=%TEMP%\openhaccp-rocni-test"`. Izberi drugo novo testno ime, če mapa že vsebuje podatke; ne uporabljaj običajne mape `OpenHACCP`. Nastavitev velja samo za to okno in programe, ki jih zaženeš iz njega.
2. Zaženi `OpenHACCP.exe`. Počakaj na prvi zagon in odpri naslov, ki ga izpiše program. Ne nameščaj PostgreSQL posebej.
3. [ ] Ustvari testni obrat in testni skrbniški račun. Izberi jezik, preizkusi slovenski začetni osnutek, prilagodi eno predlogo, shrani izmišljeno evidenco in preveri, da je po osvežitvi še na voljo. Osnutek ni potrditev skladnosti ali nadomestilo za strokovni pregled.
4. [ ] Zapri program s **Ctrl+C** in počakaj, da izpiše zaustavitev PostgreSQL in se vrne poziv. Znova zaženi EXE iz istega okna; preveri iste testne podatke in se ponovno varno odjavi oziroma ustavi program.

## Kopija, preverjanje in ločena obnova

1. [ ] V istem ukaznem pozivu zaženi `OpenHACCP-kopije.cmd` in preveri, da se prikažejo možnosti za kopijo, preverjanje in ločeno testno obnovo. Preveri tudi opozorili o nešifriranem ZIP in izbrisih.
2. [ ] Izberi **Ustvari varnostno kopijo**, jo shrani kot nov ZIP zunaj podatkovne mape in počakaj na uspešen rezultat ter preverjanje. ZIP vsebuje tudi ključe in ni šifriran. Poskus z istim imenom mora zavrniti prepis; obstoječa datoteka mora ostati nespremenjena.
3. [ ] V meniju izberi **Preveri kopijo brez obnove**. Program mora sporočiti uspeh za novo veljavno kopijo. Uspešna kontrolna vsota ne zagotavlja pravilnosti baze ali pristnosti kopije.
4. [ ] Ustvari novo prazno **nadrejeno** mapo, na primer `%TEMP%\openhaccp-rocna-obnova`. Izberi **Pripravi ločeno testno obnovo**, testni ZIP in to mapo. Če pri vprašanju o novejšem dnevniku izbereš »Ne«, gre izključno za izoliran preizkus. Preveri, da nastane `OpenHACCP` znotraj izbrane mape. Ponovni poskus v isti cilj mora biti zavrnjen brez prepisovanja.
5. [ ] V prvotnem ukaznem pozivu nastavi `set "LOCALAPPDATA=%TEMP%\openhaccp-rocna-obnova"` in zaženi `OpenHACCP.exe`. Preveri testni obrat in shranjeno evidenco, nato s Ctrl+C varno ustavi program. To ne preveri vseh podatkov ali pravilnosti postopkov v dejanskem obratu.
6. [ ] Če imaš **testni** novejši dnevnik iz iste ustavljene testne namestitve, posebej preizkusi še izbiro dnevnika v novem praznem cilju. Izvora in popolnosti dnevnika aplikacija ne more dokazati; strokovno preveri vse poznejše izbrise pred kakršno koli dejansko obnovo.

## Zaključek

- [ ] Zapiši uspeh ali napako pri vsakem koraku; ne označi preskočenega koraka kot uspešnega. Če Windows ali protivirusni program izdajo blokira, zapiši obvestilo; zaščit ne izključuj na slepo.
- [ ] Po varni zaustavitvi preveri, katere mape in kopije so res testne, nato jih varno odstrani v skladu s pravili naprave. Ne odstranjuj običajne namestitve, drugih map ali edinih kopij.
- [ ] Za dejansko obnovo v obstoječi obrat ohrani novejše podatke, ključe in dnevnik izbrisov ter poišči strokovno pomoč. Ustvarjena ločena obnova ni produkcijska zamenjava in ni dokaz skladnosti s predpisi.
