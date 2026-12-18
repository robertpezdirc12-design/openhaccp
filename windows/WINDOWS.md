# OpenHACCP za Windows x64

`OpenHACCP.exe` ob prvem zagonu sam razširi program, Node.js in PostgreSQL ter ustvari lokalno podatkovno zbirko in naključne ključe. Ločena namestitev Dockerja, Node.js ali PostgreSQL ni potrebna. Izdaja ni digitalno podpisana.

1. Prenesi `OpenHACCP.exe` in ga zaženi v svojem običajnem uporabniškem računu Windows. Prvi zagon lahko traja nekaj minut. Potrebnega je dovolj prostega prostora za program in podatke.
2. Ko okno izpiše naslov, odpri http://localhost:3400/app/ in ustvari organizacijo ter skrbnika.
3. Okno pusti odprto; za varno ustavitev pritisni **Ctrl+C** in počakaj, da se zbirka ustavi. Drugi zagon uporablja iste podatke.

Program in zbirka poslušata samo na tem računalniku; dostop s telefona ni omogočen. Vrati 3400 in 55441 morata biti prosti. Za pošiljanje e-pošte je še vedno potreben ustrezen zunanji poštni strežnik. Za omrežno uporabo potrebuješ ločeno varno strežniško namestitev s HTTPS.

Podatki so v `%LOCALAPPDATA%\OpenHACCP`: `postgres` je podatkovna zbirka, `files` so priložene datoteke, `secrets.json` pa vsebuje geslo zbirke in ključ za šifriranje. Dostop do mape omeji na zaupanja vredne uporabnike Windows. **Ključa ne spreminjaj ali briši**; brez njega šifriranih podatkov ni mogoče obnoviti.

**Varnostna kopija:** ustavi aplikacijo in kopiraj celotno mapo `%LOCALAPPDATA%\OpenHACCP` na varno mesto; redno preizkusi obnovo. Varnostna kopija vsebuje občutljive podatke in ključe. Pred posodobitvijo jo vedno ustvari. Nova izdaja se razširi v ločeno mapo `versions`, podatki pa ostanejo na mestu. Ne vračaj stare različice čez migrirano zbirko brez preverjene obnove. Če je prvi zagon prekinjen ali manjka `secrets.json`, program podatkov ne briše samodejno; preveri stanje in po potrebi obnovi kopijo.
