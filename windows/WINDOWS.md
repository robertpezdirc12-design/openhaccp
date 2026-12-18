# OpenHACCP za Windows brez Dockerja

Ta paket je prenosni program za **Windows x64**: `OpenHACCP.exe` zažene priloženi Node.js in aplikacijo v brskalniku. EXE ni samostojen: najprej razširi **celoten ZIP**. Docker in ločena namestitev Node.js nista potrebna; **PostgreSQL je treba namestiti in zagnati posebej**. Izdaja ni digitalno podpisana.

1. Namesti PostgreSQL (18 je preverjena različica) in ustvari prazno zbirko `openhaccp` ter lastnega uporabnika z geslom in pravicami do nje. Podatkovne zbirke ne izpostavljaj javnemu omrežju.
2. V mapi `%LOCALAPPDATA%\OpenHACCP` ustvari `config.env`: kopiraj `config.env.example` iz ZIP-a in spremeni `DATABASE_URL`. Posebne znake v uporabniškem imenu in geslu URL-kodiraj. Datoteka vsebuje skrivnosti: dostop do mape omeji na zaupanja vredne uporabnike Windows.
3. V PowerShell ustvari ključ s kriptografskim generatorjem:

   ```powershell
   $b = New-Object byte[] 32
   [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
   [Convert]::ToBase64String($b)
   ```

   Rezultat brez presledkov vstavi kot `DATA_KEY=...`. Ključ varno shrani skupaj z varnostno kopijo; po začetku uporabe ga ne spreminjaj. Izgubljen ključ pomeni izgubo dostopa do šifriranih podatkov.
4. Zaženi `OpenHACCP.exe`, počakaj na zagon in odpri http://localhost:3400/app/. Ob prvem obisku ustvari organizacijo in skrbnika. Aplikacija se ustavi s Ctrl+C ali zaprtjem okna. Migracije se izvedejo samodejno.

Aplikacija posluša **samo na tem računalniku** (`127.0.0.1`), zato s telefonov in drugih računalnikov ni dostopna. Za uporabo v omrežju potrebuješ ločeno, varno strežniško namestitev s HTTPS. Za e-pošto nastavi lasten SMTP; brez tega pošiljanje sporočil ne bo delovalo. Passkey in zunanje povezave potrebujejo ustrezno konfiguracijo izvora.

**Varnostna kopija:** redno kopiraj zbirko PostgreSQL (npr. `pg_dump`), mapo `%LOCALAPPDATA%\OpenHACCP\files` in konfiguracijo/ključ, ter preizkusi obnovo. Pred posodobitvijo ustavi aplikacijo in naredi kopijo; razširi novo izdajo v novo mapo. Podatkovne mape ne briši. Ne vračaj stare različice čez migrirano zbirko brez preverjene obnove. Več: `docs/operations.md` v izvornem repozitoriju.
