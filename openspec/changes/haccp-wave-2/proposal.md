## Why

`haccp-core` pokriva obvezne evidence, vendar zahteva stalni Wi-Fi, nemško govoreče osebje in lastnika, ki sam preverja odprte naloge. Primerjava funkcij z DIE HACCP APP, CheckTouch in flowtify (`openhaccp-research/feature-gap.md`) ter dosje kažeta, kaj majhen obrat še pogreša: vnos brez omrežja, vnosne zaslone v jeziku osebja, e-poštne opomnike in eskalacijo, območja in lokacije, dogodke zunaj načrta, proste kontrolne sezname z ogledi in seznamom pomanjkljivosti, daljše urnike, papirni obrazec ob izpadu in proizvajalcu nevtralen vmesnik za temperaturne senzorje. Sprememba odpravi te vrzeli brez opustitve načel `haccp-core`: en mehanizem kontrol, vnosi samo z dodajanjem in verigo zgoščenih vrednosti, brez antidatiranja, omejitve s pravno podlago.

## What Changes

- **Vnos brez povezave kot namestljiva PWA**: storitveni delavec za lupino in sredstva, paket brez povezave s predlogami, omejitvami in osebami, čakalna vrsta v napravi (IndexedDB), sinhronizacijska končna točka s potrdili po vnosih. Vnosi ohranijo čas naprave; pravilo »pozno vneseno« iz `haccp-core` ostane; odstopanje časa naprave se izmeri in zabeleži; PIN se preveri ob pošiljanju; nič se tiho ne zavrže.
- **Vnosni zasloni v sedmih jezikih** (de, en, tr, pl, ro, uk, ar s pisanjem od desne proti levi); jezik po zaposlenem in postaji; besedila priloženih predlog so prevedena, dokler je nemška različica nespremenjena. Administrativne strani, PDF in CSV ostanejo nemški.
- **E-poštna obvestila**: takojšnje obvestilo ob odstopanju, opomnik pred koncem okna, dnevno poročilo ob določeni uri, dvostopenjska eskalacija odprtih odstopanj in zamujenih pomanjkljivosti, dokumenti pred potekom; nastavitve po računu, povezava za odjavo po vrsti, izhodna vrsta s ponavljanjem in odpravljanjem dvojnikov.
- **Sprejem meritev za senzorje in zunanje sisteme**: vir po napravi z lastnim žetonom, `POST /api/v1/ingest/readings`, meritve samo z dodajanjem, samodejna izpolnitev odprtih zapadlosti pri vrednostih znotraj omejitev, alarm z ročno ponovno meritvijo ob trajni prekoračitvi in obvestilo ob manjkajočih vrednostih.
- **Lokacije in območja**: več lokacij na organizacijo (ena veriga, en račun), območja po lokaciji, postaje vezane na lokacijo, filtri v Danes, evidenci in izvozu.
- **Delo z zapadlostmi**: prestavitev za en dan z razlogom (ne temperaturnih kontrol), načrtovanje enkratne zapadlosti, zaključek območja z enim dotikom (samo čiste predloge da/ne), skupinski vnos obhoda na eni strani, opomba pri vsakem vnosu, obvezna fotografija ob odstopanju.
- **Urniki** vsakih n dni ter vsake 2, 3, 6 ali 12 mesecev.
- **Kontrolni seznami, dogodki, ogledi**: vrsti polj razdelek in opomba, odgovor »ne velja« z razlogom, do 60 polj, PDF posameznega vnosa; prijava dogodka kot predloga mehanizma; ogled s seznamom pomanjkljivosti (odgovorni, rok, zaključek).
- **Kopiranje predlog in naprav.**
- **Evidenca in izvoz**: temperaturni potek po napravi, izvoz XLSX, prazen papirni obrazec po predlogi in obdobju, filter lokacije, oznake »vneseno brez povezave«, »senzor« in »čas naprave odstopa« v seznamu, PDF in CSV.
- **Dokumenti z datumom veljavnosti** (poročila o zatiranju škodljivcev, vzdrževalna in kalibracijska potrdila) ter opomnik.
- **NEZDRUŽLJIVA SPREMEMBA (baza)**: `check_entry.performed_by_person_id` je pri senzorskih vnosih (`via = 'sensor'`) prazen; novi vnosi uporabljajo kanonično obliko 2 (dodatno lokacija, opomba, način vnosa). Stari vnosi ohranijo obliko 1 in ostanejo preverljivi.
- **NEZDRUŽLJIVA SPREMEMBA (baza)**: naprave pripadajo lokaciji; enoličnost imen naprav velja po lokaciji. Obstoječe organizacije dobijo lokacijo s svojim imenom.

Ni vključeno v to spremembo, z razlogi:

- **Strojna oprema senzorjev in prehodi določenega proizvajalca** (omrežni strežnik LoRaWAN, Milesight, posrednik MQTT): vzdrževanje tujih protokolov in naprav; sprejemnik meritev sprejme vrednosti vsakega sistema s HTTPS.
- **Nadzor franšiz in verig prek računov** (centrala vidi druge organizacije): drugačen model pravic in meja najemnikov; več lokacij v eni organizaciji zadostuje malemu obratu s podružnico.
- **Enotna prijava poleg obstoječega OIDC ogrodja** (SAML, LDAP, posebnosti Azure): mali obrat je ne potrebuje.
- **Izvorne aplikacije za iOS in Android**: PWA pokriva kamero, domači zaslon in delo brez povezave; računi v trgovinah in dve kodni bazi niso sorazmerni.
- **Odobreni obrati po Uredbi (ES) št. 853/2004**: lastne obveznosti (identifikacijska oznaka, vzorčenje), lastna ciljna skupina.
- **Vse, kar zahteva plačljivo zunanjo storitev** (SMS, uvoz in prevajanje z AI, potisna obvestila prek plačljive storitve, zemljevidi). Web Push prek storitev brskalnika je brezplačen, vendar sledi pozneje (nova odvisnost, iOS samo po namestitvi).
- Pozneje (navedeno v `feature-gap.md`): Web Push, etikete pripravljenih jedi, odgovorni po predlogi, ponovljive vrstice (postavke pri prejemu blaga), pogojna dodatna vprašanja, večstopenjska naknadna kontrola, potrditev vodstva, opravilo za izbris po poteku hrambe, nalepke QR, zunanje izpolnjevanje prek povezave, uvoz in izvoz predlog, koledarski pogled, samodejno mesečno poročilo po e-pošti, prevajanje lastnih predlog s strani lastnika.

## Capabilities

### New Capabilities

- `offline-capture`: namestljiva PWA, paket brez povezave, čakalna vrsta, sinhronizacija s potrdili, čas naprave, preverjanje PIN ob pošiljanju, spori in zabeleženo zavrženje.
- `capture-languages`: jezikovni katalogi, jezik po osebi in postaji, smer od desne proti levi, prevod paketnih predlog, nemška administracija.
- `notifications`: takojšnje obvestilo, opomnik, dnevno poročilo, eskalacija, opozorila pred potekom, nastavitve, izhodna vrsta.
- `sensor-ingest`: merilni viri, žetoni, pogodba sprejemnega vmesnika, meritve, samodejna izpolnitev, alarm, obvestilo o izpadu.
- `sites-areas`: lokacije, območja, profil postaje, filter lokacije.
- `checklists`: razdelek, opomba, »ne velja«, velike predloge, PDF posameznega vnosa.
- `incidents`: prijava dogodka kot predloga mehanizma, pogled med odstopanji.
- `audit-findings`: ogled, seznam pomanjkljivosti, rok in zaključek.

### Modified Capabilities

`haccp-core` še ni arhiviran; njegove zmožnosti niso v `openspec/specs/`. Spremembe so zato pod istim imenom navedene kot zahteve ADDED:

- `check-schedule`: urniki vsakih n dni in v mesečnih intervalih, prestavitev, enkratna zapadlost, zaključek območja.
- `check-capture`: opomba, obvezna fotografija ob odstopanju, skupinski vnos.
- `check-record`: kanonična oblika 2, oznake načina vnosa, temperaturni potek.
- `check-templates`: kopiranje predlog in naprav.
- `inspector-export`: XLSX, papirni obrazec, filter lokacije, nove oznake v PDF.
- `documents` (ogrodje): datum veljavnosti dokumentov.

## Impact

- **Pravice modulov**: brez novih modulov. Lokacije, območja, merilni viri in organizacijske nastavitve obvestil pod `plan:write`; pomanjkljivosti pod `deviations`; profili postaj pod `settings:write`; enkratna zapadlost in prestavitev pod `plan:write` ali `deviations:write`; lastna obvestila lahko nastavi vsak račun z e-pošto; sprejemnik meritev uporablja žeton po viru namesto seje ali ključa API.
- **Revizijski dogodki** (v isti transakciji): `site.created|updated|archived`, `area.created|updated|archived`, `station_profile.updated`, `template.copied`, `equipment.copied`, `due.created`, `due.postponed`, `due.area_completed`, `sync.discarded`, `finding.created|updated|closed`, `notification_pref.updated`, `haccp_settings.updated` (nova polja), `sensor_source.created|updated|archived|token_rotated`, `sensor_alarm.opened|closed`, `document.validity_updated`. Dodata se temi webhookov `finding` in `sensor`.
- **GDPR**: novi osebni podatki so nastavitve obvestil in poslana obvestila računa (`notification_pref`, `notification`: račun, vrsta, zadeva, čas; besedila navajajo osebe samo z začetnicami), profil postaje (račun ↔ lokacija, brez osebe), potrdila sinhronizacije (`sync_receipt`: identifikator naprave, račun, rezultat) in stolpec »odgovorni« pri pomanjkljivosti kot prosto besedilo, kot pri `dish_version`. Izvoz po členu 15 povezanega računa vsebuje `notification_pref` in `notification` zadnjih 90 dni; obvestila se izbrišejo po 90 dneh, potrdila sinhronizacije po 30 dneh. Anonimizacija osebe ne uvaja novih sprememb: pomanjkljivosti in vnosi ostanejo (obveznost evidentiranja), PIN v napravi je samo šifriran in le do pošiljanja. Senzorski vnosi nimajo osebe.
- **Koda**: migracije `0008`–`0012`; spremembe mehanizma v `src/server/haccp/` (`canonical.ts`, `entries.ts`, `due.ts`, `query.ts`, nova `sensorEntries.ts`, `findings.ts`), `evaluate` se premakne v `src/shared/haccp/evaluate.ts`, da naprava oceni brez povezave; nove mape `src/server/notify/`, `src/server/sensors/`, `src/web/offline/`, `src/web/i18n/`, `src/server/packs/i18n/`; nove poti `sync.ts`, `sites.ts`, `findings.ts`, `notify.ts`, `sensors.ts`, `ingest.ts`, `manifest.ts`; `src/web/public/sw.js`.
- **Odvisnosti**: brez novih. IndexedDB, Cache Storage, WebCrypto in Service Worker so del platforme; XLSX prek `src/shared/xlsx.ts` ogrodja; e-pošta prek obstoječega transporta.
