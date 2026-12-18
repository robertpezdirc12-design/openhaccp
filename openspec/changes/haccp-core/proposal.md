## Why

Majhni živilski obrati morajo dokumentirati lastne kontrole HACCP (Uredba (ES) št. 852/2004, člen 5, LMHV § 4, IfSG § 43, Tier-LMHV § 7 in § 20a, LMIDV § 4), vendar to danes počnejo na papirju ali v zaprtih naročniških aplikacijah. OpenHACCP ogrodje spremeni v odprtokodno aplikacijo, s katero osebje v nekaj sekundah vnese kontrole na telefonu ali stenski tablici, lastnik pa nadzornemu organu preda popoln PDF, zaščiten pred nedovoljenimi spremembami.

## What Changes

- Splošni mehanizem kontrol: naprave in merilna mesta, kontrolne predloge z nespremenljivimi različicami, profili omejitev s pravno podlago in virom, urniki, materializirane zapadlosti in dnevi zaprtja.
- Vnos na strani »Danes« s ploščicami za zapadlosti, vsemi vrstami polj, vnosom po potrebi (prejem blaga, serija toplotne obdelave) in načinom postaje z imenom in štirimestnim PIN.
- Evidenca samo z dodajanjem: vnosi s časoma naprave in strežnika, oznaka »pozno vneseno«, popravki kot novi vnosi, veriga zgoščenih vrednosti na organizacijo s končno točko za preverjanje.
- Odstopanja nastanejo samodejno, zahtevajo takojšnji ukrep, lahko zahtevajo naknadno kontrolo in jih zaključi vodja kuhinje ali lastnik.
- Ekipa: osebe se razširijo v zaposlene (vloga v kuhinji, PIN, aktivnost, jezik); dokazila o potrdilu in poučitvi IfSG ter usposabljanju LMHV z zapadlostmi.
- Seznam dobaviteljev, označevanje alergenov po Prilogi II LMIV za posamezne jedi (različice, PDF), strukturiran koncept HACCP z različicami, začetno predlogo in PDF.
- Izvoz za pregled: PDF za obdobje, CSV, časovno omejena povezava samo za branje za pregledovalce.
- Paketi predlog za sedem vrst obratov kot podatki TypeScript, na novo oblikovani na podlagi zakonov in informativnega lista BfR, ter čarovnik za nastavitev; podatki za javno predstavitev.
- Vloge lastnik, vodja kuhinje, zaposleni, postaja in pregledovalec; novi moduli `checks`, `plan`, `deviations`, `staff`, `allergens`, `suppliers`, `haccp`.
- **NEZDRUŽLJIVA SPREMEMBA** Vgrajene vloge se preimenujejo (skrbnik → lastnik, sodelavec → zaposleni, dostop za branje → pregledovalec); ključi `admin`, `staff`, `reader` ostanejo.
- **NEZDRUŽLJIVA SPREMEMBA** Navigacija: Danes nadomesti pregled pod `/`; komunikacija, naloge in osebe zapustijo navigacijo (koda ostane, ekipa nadomesti osebe).

V tej spremembi ni vključeno, ampak je predvideno za naslednjo spremembo `haccp-field`: vnos brez povezave kot PWA s čakalno vrsto za sinhronizacijo, vnosni zasloni v dodatnih jezikih, e-poštni opomniki in dnevno poročilo, povezava senzorjev, več lokacij na organizacijo in odobreni obrati po Uredbi (ES) št. 853/2004. Označevanje aditivov je v celoti izključeno.

## Capabilities

### New Capabilities

- `check-templates`: kontrolne predloge, nespremenljive različice, vrste polj, pravilo največjega trajanja, pravna podlaga vsake predloge.
- `equipment`: naprave in merilna mesta, profili omejitev z virom, preglasitev po napravi.
- `check-schedule`: urniki, zapadlosti, dnevi zaprtja, zamujene in preskočene zapadlosti.
- `check-capture`: pogled Danes, vnos vseh vrst polj, vnos po potrebi, fotografije in podpis.
- `station-mode`: skupne naprave, izbira osebe, PIN z zaklepom.
- `check-record`: evidenca samo z dodajanjem, popravki, veriga zgoščenih vrednosti, pozni vnosi in pregled vrzeli.
- `deviations`: odstopanje, takojšnji ukrep, naknadna kontrola, zaključek.
- `staff-records`: zaposleni, dokazila IfSG in LMHV, zapadlosti, izbris z ohranitvijo začetnic.
- `suppliers`: seznam dobaviteljev za prejem blaga.
- `allergens`: seznam alergenov po jedi v skladu s Prilogo II LMIV, različice in PDF.
- `haccp-concept`: koncept HACCP s koraki, nevarnostmi, PRP/CCP, različicami in PDF.
- `inspector-export`: PDF za pregled, CSV, časovno omejena povezava za pregled.
- `onboarding-packs`: paketi predlog po vrsti obrata, čarovnik za nastavitev, predstavitveni podatki.
- `haccp-navigation-roles`: vloge, pravice modulov, navigacija za telefon in široke zaslone.

### Modified Capabilities

- `roles-and-audit`: spremenijo se vgrajene vloge in seznam modulov.
- `platform`: navigacija, spodnja vrstica in domača stran sledijo vsakdanjemu delu HACCP namesto administraciji.

## Impact

- **Pravice modulov**: novi moduli `checks`, `plan`, `deviations`, `staff`, `allergens`, `suppliers`, `haccp`; `exports` dobi izvoze za pregled. Vgrajene vloge `admin` (lastnik), `kitchen_lead` (vodja kuhinje), `staff` (zaposleni), `station` (postaja), `reader` (pregledovalec).
- **Revizijski dogodki** (v isti transakciji kot zapis): `equipment.created|updated|archived`, `limit_profile.changed`, `template.created|updated|archived|version_created`, `closed_day.created|deleted`, `check.recorded`, `check.corrected`, `due.skipped`, `deviation.created|updated|follow_up|closed`, `staff.updated|pin_set|pin_locked|pin_reset`, `staff_record.created|updated`, `supplier.created|updated|archived`, `dish.created|updated|version_created`, `haccp_concept.draft_saved|released`, `export.inspector_pdf`, `export.csv`, `inspector_link.created|revoked|used`, `pack.installed`, `haccp_settings.updated`. Dodata se temi webhookov `check` in `deviation`.
- **GDPR**: novi osebni podatki so ime, začetnice, vloga v kuhinji, zgoščena vrednost PIN in želeni jezik pri osebi, dokazila (`staff_record` s potrdili kot datotekami), izvajalec posameznega vnosa (`check_entry`), podpisi in fotografije v vnosih ter povezava račun ↔ oseba. Izvoz po členu 15 (`ART15_TABLES`, `src/server/routes/privacy.ts`) vsebuje `staff_record`, `check_entry` (kot izvajalec) in povezani račun (`app_user.person_id`: ime, e-pošta, vloge). Anonimizacija (`src/server/gdpr/service.ts`) izbriše dokazila in datoteke, zgoščeno vrednost PIN in jezik, ime nadomesti z »Anonimizirano« in ohrani začetnice; vnosi zaradi obveznosti evidentiranja (Uredba (ES) št. 852/2004, člen 5, odst. 4) ostanejo nespremenjeni in nato kažejo samo začetnice. Dobavitelji so podjetja; vnesena kontaktna oseba ni zapis `person` in se ob arhiviranju dobavitelja ne izbriše (odprto vprašanje v design.md).
- **Koda**: šest novih migracij `0002`–`0007`, `src/server/haccp/` (mehanizem), `src/server/packs/`, `src/server/routes/haccp/`, `src/shared/haccp/`, `src/web/pages/haccp/`, `src/server/pdf/table.ts`; spremembe `policy.ts`, `access.ts`, `db.ts`, `app.ts`, `index.ts`, `nav.ts`, `App.tsx`, `Shell.tsx`, `privacy.ts`, `gdpr/service.ts`, `demo/seed.ts`.
- **Odvisnosti**: brez novih; PDF s pdfkit, zgoščene vrednosti z `node:crypto`, PIN z obstoječo funkcijo Argon2.
