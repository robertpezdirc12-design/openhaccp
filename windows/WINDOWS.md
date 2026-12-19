# OpenHACCP za Windows x64

`OpenHACCP.exe` ob prvem zagonu sam razširi program, Node.js in PostgreSQL ter ustvari lokalno podatkovno zbirko in naključne ključe. Ločena namestitev Dockerja, Node.js ali PostgreSQL ni potrebna. Izdaja ni digitalno podpisana.

1. Prenesi `OpenHACCP.exe` in ga zaženi v svojem običajnem uporabniškem računu Windows. Prvi zagon lahko traja nekaj minut. Potrebnega je dovolj prostega prostora za program in podatke.
2. Ko okno izpiše naslov, odpri http://localhost:3400/app/ in ustvari organizacijo ter skrbnika.
3. Okno pusti odprto; za varno ustavitev pritisni **Ctrl+C** in počakaj, da se zbirka ustavi. Drugi zagon uporablja iste podatke.

Program in zbirka poslušata samo na tem računalniku; dostop s telefona ni omogočen. Vrati 3400 in 55441 morata biti prosti. Za pošiljanje e-pošte je še vedno potreben ustrezen zunanji poštni strežnik. Za omrežno uporabo potrebuješ ločeno varno strežniško namestitev s HTTPS.

Podatki so v `%LOCALAPPDATA%\OpenHACCP`: `postgres` je podatkovna zbirka, `files` so priložene datoteke, `secrets.json` pa vsebuje geslo zbirke in ključ za šifriranje. Dostop do mape omeji na zaupanja vredne uporabnike Windows. **Ključa ne spreminjaj ali briši**; brez njega šifriranih podatkov ni mogoče obnoviti.

**Varnostna kopija:** ustavi aplikacijo in kopiraj celotno mapo `%LOCALAPPDATA%\OpenHACCP` na varno mesto; redno preizkusi obnovo. Varnostna kopija vsebuje občutljive podatke in ključe. Pred posodobitvijo jo vedno ustvari. Nova izdaja se razširi v ločeno mapo `versions`, podatki pa ostanejo na mestu. Ne vračaj stare različice čez migrirano zbirko brez preverjene obnove. Če je prvi zagon prekinjen ali manjka `secrets.json`, program podatkov ne briše samodejno; preveri stanje in po potrebi obnovi kopijo.

Za varen ročni preizkus na drugem računalniku uporabi priloženi [kontrolni seznam](WINDOWS-PREIZKUS.md). Avtomatizirani Windows testi ne nadomeščajo preizkusa na tvoji napravi.

## Meni za kopije in testno obnovo

Iz Windows paketa shrani `OpenHACCP-kopije.cmd` v **isto mapo** kot `OpenHACCP.exe` in ga dvoklikni. Odpre se meni za ustvarjanje kopije, njeno preverjanje ali pripravo ločene testne obnove. Po izbiri se odpre konzola in izbirno okno; konzolo pusti odprto do konca in preberi rezultat. Meni lahko odpreš tudi z `OpenHACCP.exe --maintenance`. Običajni dvoklik EXE še vedno zažene aplikacijo kot doslej.

Pred izdelavo kopije aplikacijo ustavi s Ctrl+C in počakaj, da se ustavi zbirka. ZIP vsebuje ključe in osebne podatke ter ni šifriran. Obnova je samo priprava ločene kopije: pred dejansko uporabo obvezno preveri poznejše izbrise osebnih podatkov in ne prepisuj obstoječe namestitve.

## Varnostna kopija z izbirnim oknom

1. Aplikacijo ustavi s **Ctrl+C** in počakaj, da se okno zapre in PostgreSQL ustavi.
2. Na namizju naredi bližnjico do `OpenHACCP.exe`. V lastnostih bližnjice za navedeno pot do programa dodaj presledek in `--backup`. Primer cilja: `"C:\Prenosi\OpenHACCP.exe" --backup`.
3. Zaženi to bližnjico in v oknu izberi novo datoteko ZIP **zunaj** podatkovne mape OpenHACCP. Za poznejše kopije izberi novo ime. Alternativa v ukazni vrstici je `OpenHACCP.exe --backup "D:\Kopije\kopija.zip"`.

Program po zapisu ponovno prebere ZIP in preveri kontrolni seznam, obliko morebitnega dnevnika izbrisov in vse datoteke, preden sporoči uspeh. Dnevnik je omejen na 64 MiB; če je prevelik ali poškodovan, ga ne briši in poišči strokovno pomoč. To lahko traja in zahteva ponovno branje celotne kopije. Če preverjanje ne uspe, javi napako in poskuša novo nepopolno kopijo odstraniti. Program zavrne kopiranje, če je aplikacija zagnana, če obstaja nerešena oznaka anonimizacije v `files\.erasure-pending`, če v podatkovni zbirki še obstaja `postmaster.pid`, če manjkajo ključi ali če cilj že obstaja. Po nepravilnem izklopu lahko PID datoteka ostane: ne briši je na pamet; preveri, da je zbirka ustavljena, in po potrebi poišči pomoč. Simbolične povezave in preusmerjene mape niso podprte. Neuspešna kopija se poskuša odstraniti; če odstranitev ni mogoča, je treba nepopolno datoteko varno izbrisati.

ZIP vsebuje zbirko, priloge, dnevnik izbrisov in `secrets.json`, ne pa zamenljivih programskih datotek v `versions` ali dnevniških datotek PostgreSQL. **Ni šifriran** in vsebuje osebne podatke ter ključ: zaščiti ga pred nepooblaščenim dostopom, hrani ločeno od računalnika in ga varno izbriši, ko ni več potreben. Preveri tudi razpoložljiv prostor.

Kopija ni samodejna in ustvarjen ZIP sam po sebi še ne dokazuje uspešne obnove. Nove kopije vsebujejo kontrolni seznam imen, velikosti in kontrolnih vsot posameznih datotek; ta ni digitalni podpis in ne dokazuje izvora ali pristnosti kopije. Za preverjanje obnove uporabi ločeno prazno testno okolje z združljivo različico programa in PostgreSQL; obstoječe namestitve ne prepisuj. ZIP ne ohrani dovoljenj NTFS: mapa obnove mora imeti ustrezna, omejena dovoljenja za uporabnika Windows, pod katerim teče PostgreSQL. Pred dejansko obnovo naj novejše podatke in ključe zavaruje strokovnjak. Še posebej preveri **novejši dnevnik izbrisov osebnih podatkov**: obnova stare kopije ga ne sme izgubiti ali obuditi pozneje izbrisanih podatkov. Za pripravo ločene kopije je na voljo spodnja možnost; ne nadomešča strokovne obnove v obstoječi namestitvi.

## Obnova v novo ločeno mapo

1. Shrani in varno ustavi trenutni program. Na namizju naredi novo bližnjico do istega `OpenHACCP.exe` ter v njenem cilju za potjo dodaj `--restore`. Zaženi bližnjico, izberi ZIP in nato obstoječo mapo, v kateri še **ni** mape `OpenHACCP`. Program v njej ustvari novo ločeno mapo `OpenHACCP`; obstoječih podatkov nikoli ne prepiše. Alternativa: `OpenHACCP.exe --restore "D:\Kopije\kopija.zip" "D:\Preizkus"`.
2. Za **izoliran preizkus** odpri ukazni poziv, nastavi `set "LOCALAPPDATA=D:\Preizkus"` (uporabi dejansko izbrano mapo) in v istem oknu zaženi `OpenHACCP.exe`. Pred tem mora biti druga lokalna namestitev ustavljena, saj uporablja ista vrata. Program razširi svoje datoteke, ki niso bile del ZIP.
3. Preglej podatke in priloge. Zapri testni program. Za dejansko obnovo v obstoječi obrat poišči strokovno pomoč; novejših podatkov ali dnevnika izbrisov ne prepisuj s staro kopijo.

Orodje preveri zahtevane datoteke, obliko ključev, različico PostgreSQL, velikosti, varne poti in obliko morebitnega dnevnika izbrisov (do 64 MiB). Preverjanje oblike ne dokazuje popolnosti ali izvora dnevnika. Pri novih kopijah med obnovo preveri tudi kontrolni seznam vseh map in datotek ter kontrolne vsote: ob manjkajoči, dodatni ali spremenjeni datoteki obnovo prekine. Kontrolni seznam je v istem ZIP in **ni podpisan**: namerna sprememba datotek in seznama lahko ostane neopažena. Ne zagotavlja pravilnosti ali uporabnosti zbirke. Uporabi le zaupanja vreden ZIP in preizkusi obnovljeno zbirko.

Stare kopije brez kontrolnega seznama niso samodejno preverljive. Izbirno okno pred nadaljevanjem zahteva posebno potrditev; pri ukazni vrstici za znano starejšo kopijo uporabi `--restore-legacy "D:\Kopije\stara.zip" "D:\Preizkus"`. Če kontrolni seznam obstaja, se preverja tudi pri tej možnosti; pokvarjene kopije ni mogoče z njo preskočiti. Program na ustvarjeni mapi nastavi omejena dovoljenja za trenutnega uporabnika, sistem in skrbnike, ne pa drugih uporabnikov. Ob neuspehu se začasna mapa poskuša izbrisati; če to ne uspe, opozorilo pokaže njeno pot in poskrbeti je treba za varen izbris.

## Novejši dnevnik izbrisov ob testni obnovi

Po izbiri ZIP in cilja program vpraša, ali imaš **novejši popolni** `files\erasure-log.jsonl` iz iste namestitve. Izvorno aplikacijo pred tem varno ustavi. Če tak dnevnik imaš, ga izberi: po preverjanju ZIP ga program doda za dnevnik iz kopije, ne da bi spremenil izvora. Ob prvem zagonu obnovljene aplikacije se zapisi poskusijo ponovno izvesti, preden strežnik sprejema zahtevke. Napačen ali prekinjen dnevnik ustavi obnovo oziroma zagon; datotek ne briši, ampak jih varno shrani in poišči strokovno pomoč.

Iz ukazne vrstice je možnost `OpenHACCP.exe --restore-with-log "D:\Kopije\kopija.zip" "D:\Preizkus" "D:\Novejsi\erasure-log.jsonl"`. Običajna `--restore` s podanima potema dnevnika ne doda. Izbrani dnevnik mora biti iz iste namestitve ter vsebovati vse dogodke in morebitne preklice po datumu kopije. **Program ne more preveriti izvora ali popolnosti dnevnika**, niti ugotoviti, ali obstajajo poznejši zapisi v bazi, ki se še niso zapisali v datoteko. Zato to ni jamstvo, da se izbrisani podatki ne bodo vrnili; ločeno obnovo in dejansko uporabo mora pregledati strokovnjak. Če dnevnika nimaš, izberi samo izoliran preizkus in obnovljenih podatkov ne uporabljaj kot produkcijske.

## Preverjanje kopije brez obnove

Za hitro preverjanje nove ZIP kopije ustvari bližnjico z možnostjo `--verify` in v oknu izberi kopijo. V ukazni vrstici uporabi `OpenHACCP.exe --verify "D:\Kopije\kopija.zip"`. Ukaz prebere arhiv in preveri poti, obvezne datoteke, obliko morebitnega dnevnika izbrisov, kontrolni seznam in vsote datotek, ne ustvari obnovljene mape in ne spreminja namestitve ali ZIP. Zahteva čas za branje vseh podatkov. Starih kopij brez kontrolnega seznama ne more potrditi. Uspeh **ni dokaz pristnosti**, pravilnosti podatkovne zbirke ali uporabnosti obnove; redno preizkusi obnovo v ločenem okolju. Pred dejansko uporabo preveri tudi vse izbrise po datumu kopije; test ne pregleda novejšega dnevnika izbrisov.

Če je izdelava kopije zavrnjena zaradi nerešene oznake izbrisa, ohrani trenutno zbirko in dnevnik ter poišči strokovno pomoč. Ponovni zagon s **trenutno** zbirko lahko oznako razreši, če je izbris potrjen in dnevnik berljiv. Oznaka lahko ostane tudi po prekinitvi ali neuspešni transakciji; ne pomeni, da je izbris zagotovo izveden. Ne briši je in ne obnavljaj stare kopije na pamet. Odsotnost oznak ne dokazuje, da so starejši dnevniki popolni.
