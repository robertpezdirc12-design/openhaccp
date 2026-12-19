# Delovanje

## Ena slika, trije načini

Slika Docker vsebuje API in zgrajeni spletni vmesnik. Strežnik ob zagonu izvede čakajoče migracije in šele nato sprejema zahteve; ločen korak migracije ni potreben. `GET /api/v1/health` vrne 200 in `{"ok":true}`, ko je baza dosegljiva (uporablja ga tudi `HEALTHCHECK` v sliki).

**Coolify ali drug orkestrator:** zgradi iz `Dockerfile`, vrata 3400, pot preverjanja `/api/v1/health`. Nastavi vsaj `DATABASE_URL`, `PUBLIC_URL`, `DATA_KEY` (`openssl rand -base64 32`), `SMTP_URL`, `MAIL_FROM`, `COOKIE_SECURE=true` in `TRUST_PROXY` (naslov posrednika). Priklopi nosilec na `/data` za naložene datoteke.

Če poštni posrednik ne podpisuje sam, aplikacija doda podpis DKIM: `DKIM_PRIVATE_KEY` (ključ RSA v obliki PEM kot ena vrstica Base64) in `DKIM_SELECTOR`; javni ključ dodaj kot zapis TXT `<selector>._domainkey.<domena iz MAIL_FROM>`.

**Lastni strežnik s Caddy:** ustvari `deploy/.env` z dovoljenji 600 (nikoli ga ne objavi), nastavi `DOMAIN`, `POSTGRES_PASSWORD`, `DATA_KEY`, `SMTP_URL`, `MAIL_FROM` in zaženi:

```sh
docker compose -f deploy/compose.yml --env-file deploy/.env up -d --build
```

Caddy sam pridobi potrdilo HTTPS. Odpri `https://<domain>` in ustvari organizacijo ter prvega skrbnika ali zaženi `seed:accounts` spodaj.

**Za obstoječim posrednikom (NGINX, Traefik):** dodaj `-f deploy/compose.external.yml`. Caddy se ne zažene, aplikacija pa posluša prek HTTP na `APP_BIND_ADDRESS:APP_PORT` (privzeto `127.0.0.1:3400`). `TRUST_PROXY` mora vsebovati naslov posrednika, sicer aplikacija vse obiskovalce vidi kot enega (skupna omejitev zahtev in napačni naslovi v revizijskem dnevniku).

Pomeni in privzete vrednosti vseh nastavitev so v `.env.example`.

## Ustvarjanje računov brez klikanja

```sh
ADMIN_EMAIL=… ADMIN_PASSWORD=… TEST_EMAIL=… TEST_PASSWORD=… npm run seed:accounts
# V vsebniku: docker compose … exec app node src/server/seed-accounts-cli.ts
```

Pri prazni bazi ustvari organizacijo (`ORGANIZATION_NAME`, sicer ime znamke), skrbnika in po želji testni račun z vlogo sodelavca ter zaključi nastavitev. Ponovni zagon ne spremeni obstoječih računov ali gesel. Gesla se nikoli ne izpišejo; pridobi jih iz varne shrambe, ne iz zgodovine lupine. Pri `MULTI_TENANT=true` ukaz ne deluje, saj organizacije ustvari API upravljavca.

## Iskalniki

Brez `ALLOW_INDEXING=true` vsak odgovor vsebuje `X-Robots-Tag: noindex, nofollow`, vsaka stran pa ustrezen metapodatek. Vklopi šele, ko želiš javno indeksiranje.

## Upravljavec, kolofon in zasebnost

Noga pristajalne strani, prijave in aplikacije navaja upravljavca in povezave do kolofona, politike zasebnosti in izvorne kode (AGPL-3.0, razdelek 13). Podatki so v okolju, ne v kodi:

- `OPERATOR_LINE`: besedilo, na primer ime in naslov. Prazno pomeni brez vrstice.
- `IMPRINT_URL`, `PRIVACY_URL`: povezavi do kolofona in politike zasebnosti; `%LANG%` se nadomesti z izbrano jezikovno kodo. Prazna vrednost skrije povezavo. `PRIVACY_URL` doda obvestilo pod povezavo za izkaz interesa.
- `CONTACT_URL`: cilj povezav za izkaz interesa in prijavo težave. Pri naslovu `mailto:` sta zadeva in besedilo vnaprej izpolnjena; brez vrednosti vodi na javne zahtevke GitHub.
- `HOSTED_SIGNUP_URL`: prijavna stran gostovane izdaje. Prazna vrednost prikaže, da naročanje še ni na voljo, in povezavo za interes prek `CONTACT_URL`. Nastavljena vrednost HTTP ali HTTPS omogoči prikaz cene, pogojev za podjetja, 14-dnevnega preizkusa in povezave z `lang` ter `src=landing`. Odgovor FAQ in JSON-LD sledita isti nastavitvi. Različici v `src/landing/*.html` sta med `<!--interest-->…<!--/interest-->` in `<!--signup-->…<!--/signup-->`.

### Izvorna koda te različice (`GET /source`)

Slika pri gradnji shrani trenutni commit z `git archive HEAD` v `/app/source/source.tar.gz`, SHA pa v `/app/source/GIT_SHA`. `GET /source` brez prijave vrne arhiv z glavo `X-Git-Sha`; noga prikaže tudi povezavo do kode te različice. Če `.git` v kontekstu gradnje manjka (Coolify ga odstrani), slika arhivira kontekst brez datotek, izključenih z `.dockerignore`, in brez `.env`. SHA dobi iz `GIT_SHA` ali `SOURCE_COMMIT`, ki ga nastavi Coolify. Brez arhiva pri razvoju `/source` vrne 404 in dokument o napaki, povezave pa ni. Z `.git` arhiv vsebuje le objavljene spremembe, brez njega ves kontekst: sliko gradi iz čistega stanja. Okoljska `GIT_SHA` preglasi vrednost v sliki, `SOURCE_ARCHIVE` pa pot arhiva.

Strežniški dnevnik vsebuje metodo, naslov in gostitelja zahteve, ne pa IP-naslova. Vse tri datoteke Compose omejujejo dnevnike vsebnikov na tri datoteke po 10 MB.

## Varnostno kopiranje, posodobitev in obnovitev

Bazo (`pg_dump`) in datotečni nosilec (`/data`) varnostno kopiraj skupaj in kopije prenesi s strežnika. `DATA_KEY` hrani ločeno: brez njega skrivnosti TOTP, OIDC in spletnih kavljev niso berljive, z drugim ključem pa se strežnik ne zažene.

Vsaka anonimizacija je v bazi (`erasure_log`) in dodana v `FILES_DIR/erasure-log.jsonl`. Ob zagonu strežnik ponovno anonimizira vsako osebo iz te datoteke, ki jo je obnovljena baza vrnila. Zato ob obnovi ohrani aktualni `erasure-log.jsonl`. Če je dnevnik neberljiv, vsebuje neveljavno vrstico ali ni zaključen z novo vrstico, se zagon ustavi, namesto da bi poškodovane zapise preskočil. Ohrani izvirnik in se posvetuj s strokovnjakom; dnevnika ne izbriši in poškodbe ne odpravljaj z ugibanjem. Odsotnosti novejših dogodkov ni mogoče zaznati zgolj iz stare kopije, zato je treba zagotoviti popoln aktualni dnevnik iste namestitve.

Zapis anonimizacije v zunanji dnevnik se poskusi zapisati in sinhronizirati po uspešni transakciji baze. Ti dve operaciji nista atomski: prekinitev med njima ali napaka shrambe lahko pusti zapis le v trenutni bazi. Če API vrne `journalWarning: true`, je anonimizacija v trenutni bazi **že izvedena**, zapis dnevnika pa ni potrjen. Zavaruj trenutno bazo, odpravi napako shrambe in jo ponovno zaženi z isto bazo, da se manjkajoči zapisi dopolnijo; stare kopije ne obnavljaj, dokler niso novejši izbrisi preverjeni. Opozorilo ni nadomestilo za nadzor strežniških dnevnikov: pri prekinitvi pred odgovorom ga uporabnik morda sploh ne prejme. Niti uspešna sinhronizacija sama ne dokazuje popolnosti zunanjega dnevnika ali njegove prisotnosti na drugi napravi.

Pred novo anonimizacijo se v `FILES_DIR/.erasure-pending` zapiše oznaka, ki se odstrani šele po potrjenem zapisu dnevnika. Če se ob ponovnem zagonu oznaka ujema z izbrisom v trenutni bazi, program preveri oziroma dopolni dnevnik in ponovi potrebne izbrise. Če se ne ujema, je poškodovana ali je izbris morda ostal brez potrditve transakcije, se zagon ustavi: oznaka sama **ni dovoljenje za izbris**. Shrani trenutno zbirko, datoteke in dnevnike ter poišči strokovno pomoč; oznak ne briši na pamet. Windows izdelava kopije ob nerešeni oznaki zavrne kopiranje. Oznake se uporabljajo šele od te različice in niso popoln dokaz celovitosti; odvisne so od delovanja nosilca, sinhronizacije in ohranitve podatkov. Pri več strežniških instancah lahko zagon ene ob vzporedni anonimizaciji druge začasno obstane; ne odstranjuj oznake in zagon ponovi, ko se operacija konča.

Z datotekami Compose iz `deploy/` (za lastnim posrednikom povsod dodaj `-f deploy/compose.external.yml`):

```sh
dc="docker compose -f deploy/compose.yml --env-file deploy/.env"
# Kopiraj zunaj repozitorija, sicer lahko izpis med gradnjo zaide v sliko.
$dc exec -T db pg_dump -U openapps -Fc openapps > ../db.dump && $dc exec -T app tar -C /data -czf - . > ../files.tgz
# Posodobi (najprej varnostna kopija; migracije se izvedejo ob zagonu).
git pull && $dc up -d --build
# Obnovi: zamenja podatkovno bazo.
$dc stop app
$dc exec -T db dropdb -U openapps openapps && $dc exec -T db createdb -U openapps openapps
$dc exec -T db pg_restore -U openapps -d openapps --exit-on-error < ../db.dump
$dc run --rm -T --no-deps --entrypoint tar app -C /data --exclude ./erasure-log.jsonl -xzf - < ../files.tgz
$dc up -d
```

## Edini skrbnik je izgubil telefon in obnovitvene kode

Drug skrbnik lahko ponastavi drugi faktor pod Nastavitve → Računi. Če ga ni, na strežniku izvedi spodnje; to zaobide revizijski dnevnik, zato poseg posebej zabeleži:

```sql
update app_user set totp_secret_encrypted = null, totp_pending_secret_encrypted = null, totp_enabled_at = null, totp_last_step = null where lower(email) = lower('admin@example.org');
delete from totp_recovery_code where user_id = (select id from app_user where lower(email) = lower('admin@example.org'));
delete from session where user_id = (select id from app_user where lower(email) = lower('admin@example.org'));
```

## Drugi faktor prek ponudnika identitete (OIDC)

Če ponudnik identitete že zahteva MFA, lahko prijava OIDC nadomesti TOTP: `OIDC_TRUST_MFA=true` (privzeto izklopljeno), `OIDC_MFA_AMR` (vrednosti `amr`, ki pomenijo MFA, privzeto `mfa`) in po želji `OIDC_MFA_ACR`. Zadostuje posamezna navedena vrednost, ne kombinacija (RFC 8176). Pri `MULTI_TENANT` možnosti ni mogoče vklopiti. Po izklopu se ob ponovnem zagonu končajo vse seje, ki so se nanjo opirale.

## Gostovanje za več organizacij

1. Nastavi `MULTI_TENANT=true` in `OPERATOR_TOKEN` z vsaj 32 naključnimi znaki. `DEMO_MODE` s tem ni združljiv; odprta stran za nastavitev se zapre.
2. Gostiteljsko ime vsake organizacije usmeri na strežnik (nadomestno potrdilo ali TLS na zahtevo, omejen na ustvarjena imena).
3. Ustvari organizacijo in prvega skrbnika:

   ```sh
   curl -X POST https://<host>/api/v1/operator/tenants \
     -H "X-Operator-Token: $OPERATOR_TOKEN" -H 'content-type: application/json' \
     -d '{"organizationName":"Beispiel gGmbH","hostname":"beispiel.example-hosting.de","adminName":"Erika Mustermann","adminEmail":"erika@example.org"}'
   ```

Skrbnik prejme povabilo na gostiteljskem imenu organizacije. `GET /api/v1/operator/tenants` izpiše organizacije, `PATCH /api/v1/operator/tenants/<id>` spremeni ime ali gostitelja. Sporočila pošilja `MAIL_FROM` z imenom organizacije, njen naslov je Reply-To; `MAIL_PER_MINUTE_MAX` omejuje hitrost po organizacijah. Upravljavec obdeluje podatke po naročilu in mora skleniti pogodbo po členu 28 GDPR.

**Ob odhodu organizacije:** izvozi z `GET /api/v1/operator/tenants/<id>/export.zip` (glava `X-Operator-Token`) in nato uporabi `DELETE /api/v1/operator/tenants/<id>` z `{"confirmHostname":"…"}`. Brisanje začasno izklopi sprožilnike in potrebuje povezavo superuporabnika; pred potrditvijo preveri vse tuje ključe ter se zabeleži v `operator_event` in dnevnik brisanj.

## Razširitve za razcep

Razcep, na primer gostovana izdaja z obračunavanjem, lahko doda kodo brez spreminjanja skupnih datotek. Brez obeh vstopnih datotek aplikacija deluje enako kot brez razširitvenih točk.

- **Strežnik:** `src/cloud/server/index.ts` z `export default` za `ServerExtension` ali seznam iz `src/server/extensions.ts`. Polja: `name`; `plugin` (Fastify, registriran po vseh vgrajenih poteh); `jobs` (dodatne vrste opravil z `label`, `resultPath`, `run`; migracija razširi `job_kind_check`); `hourly(db)` (urna opravila); `migrations` (absolutne mape z `*.sql`, izvedejo se po vgrajenih, imena se ne smejo ponoviti); `checkConfig()` (ob napačni konfiguraciji sproži napako pri zagonu); `limits`.
- **Omejitve:** `src/server/limits.ts`. `limits.assertCanAdd({ db, organizationId, what, bytes })` se preveri pred ustvarjanjem lokacije (`site`), vira meritev (`sensor_source`) ali nalaganjem datoteke (`file`, z `bytes`); sproženi `Problem` zahtevo zavrne. `limits.writeGuard(req)` se izvede pred vsako zapisovalno zahtevo API (ne GET/HEAD/OPTIONS), potem ko je `req.actor` znan, tudi za vhode senzorjev in API upravljavca; sam določi izjeme, na primer prijavo in izvoze.
- **Splet:** `src/web/extensions.ts` naloži `src/cloud/web/index.ts` ali `.tsx` z `export default` za `WebExtension`: `routes` (`{ path, component }`, strani v lupini), `nav` (vnosi kot v `src/web/lib/nav.ts`, `label` kot ključ `texts`, pretvorjen v `TextKey`), `banners` (komponente nad vsako prijavljeno stranjo) in `texts` (`{ de, en }`).
- Slika Docker kopira celotni `src`, tudi `src/cloud`.
