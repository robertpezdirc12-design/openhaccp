import type { Pack, PackTemplate } from './types.ts';

// Starting points, not a legally approved HACCP plan. No numeric limit here is represented as statutory.
const HYGIENE = 'https://eur-lex.europa.eu/legal-content/SL/LSU/?uri=CELEX:32004R0852';
const TRACE = 'https://eur-lex.europa.eu/legal-content/SL/TXT/?uri=CELEX:32002R0178';
const ALLERGEN = 'https://eur-lex.europa.eu/legal-content/SL/TXT/?uri=CELEX:32011R1169';
const SI_ALLERGEN = 'https://pisrs.si/Pis.web/pregledPredpisa?id=URED6495';
const yes = (key: string, label: string) => ({ key, type: 'yes_no' as const, label, required: true, expected: true, ...(key === 'merilo' || key === 'meja' ? {} : { allowNa: true }) });
const checklist = (key: string, name: string, intro: string, fields: PackTemplate['definition']['fields'], sourceUrl = HYGIENE, legalBasis = 'Preveri ustreznost za svoj obrat; vir je naveden za orientacijo.'): PackTemplate => ({
  key, name, category: 'checklist', scope: 'organization', schedule: { kind: 'on_demand' }, retentionYears: 2,
  definition: { schema: 1, intro: fields.some((f) => f.type === 'temperature') ? `${intro} Predloga ob namestitvi temperature ne presoja samodejno; po spremembi preveri nastavitve.` : intro, fields, rules: [], correctiveActions: [], legalBasis, sourceUrl },
});

/** Explicit opt-in; never replaces existing templates, values, profiles or the German trade pack. */
export const slRestaurantPack: Pack = {
  key: 'sl_restaurant', version: '2026.12.4', label: 'Slovenija: restavracija ali bar (osnutek)',
  description: 'Izhodiščne kontrole, ki jih mora obrat strokovno prilagoditi. Ni potrdilo o skladnosti.',
  equipmentSuggestions: [], conceptStarter: [],
  templates: [
    checklist('sl_prevzem', 'Prejem živil', 'Izpolni ob prejemu. Pogoje prevzema določi glede na živilo in dobavitelja.', [
      { key: 'dobavitelj', type: 'choice', source: 'suppliers', label: 'Dobavitelj', required: true },
      { key: 'zivilo', type: 'text', label: 'Živilo ali pošiljka', required: true, maxLength: 300 },
      { key: 'temperatura', type: 'temperature', label: 'Izmerjena temperatura, kadar je potrebna' },
      yes('embalaza', 'Embalaža, rok uporabe in pogoji prevoza so ustrezni'),
      yes('sledljivost', 'Podatki za sledljivost so shranjeni'),
    ], TRACE),
    checklist('sl_sledljivost', 'Sledljivost in umik živil', 'Preveri pripravljenost za sledljivost in ukrepanje. Pri dejanskem umiku ali odpoklicu ravnaj po okoliščinah in navodilih pristojnega organa.', [
      yes('podatki', 'Podatki o dobaviteljih in prejetih živilih so dostopni'),
      yes('postopek', 'Odgovorna oseba pozna postopek za nevarno živilo, umik in obveščanje'),
      yes('kontakti', 'Kontakti in podatki, potrebni za ukrepanje, so dosegljivi'),
    ], TRACE),
    checklist('sl_hlajenje', 'Pregled hladnega shranjevanja', 'Primerjaj meritev z mejo, ki jo je odgovorna oseba določila za ta živila. Samodejne temperaturne meje ta predloga nima.', [
      { key: 'naprava', type: 'text', label: 'Naprava ali mesto meritve', required: true, maxLength: 120 },
      { key: 'temperatura', type: 'temperature', label: 'Izmerjena temperatura', required: true },
      yes('meja', 'Meritev ustreza določeni meji in živilom v napravi'),
      yes('loceno', 'Živila so ustrezno ločena in zaščitena'),
    ]),
    checklist('sl_priprava', 'Varna priprava in strežba', 'Izpolni za postopek, za katerega je potreben nadzor; meje in pogostost določi obrat.', [
      { key: 'jed', type: 'text', label: 'Jed, živilo ali serija', required: true, maxLength: 120 },
      { key: 'temperatura', type: 'temperature', label: 'Temperatura, kadar je potrebna' },
      yes('postopek', 'Izvedeni so določeni pogoji priprave, časa in temperature'),
      yes('locitev', 'Preprečena je navzkrižna kontaminacija'),
    ]),
    checklist('sl_ciscenje', 'Čiščenje in razkuževanje', 'Preveri izvedbo glede na načrt obrata; interval ni predpisan s to predlogo.', [
      { key: 'obmocje', type: 'text', label: 'Prostor, površina ali oprema', required: true, maxLength: 120 },
      yes('izvedeno', 'Čiščenje in po potrebi razkuževanje sta izvedena po načrtu'),
      yes('sredstva', 'Čistila in pripomočki so ustrezno shranjeni'),
    ]),
    checklist('sl_skodljivci', 'Spremljanje škodljivcev', 'Pogostost in način pregleda določi po tveganju in načrtu obrata.', [
      yes('brez_sledi', 'Ni opaženih sledi škodljivcev'),
      yes('ukrepi', 'Predvideni zaščitni in nadzorni ukrepi so izvedeni'),
    ]),
    checklist('sl_osebje', 'Osebna higiena in usposobljenost', 'Preveri pogoje za delo z živili; podatkov o zdravju ne vpisuj v to evidenco.', [
      yes('higiena', 'Zaposleni izvajajo navodila za osebno higieno'),
      yes('usposabljanje', 'Za delo z živili so zagotovljena ustrezna navodila in usposabljanje'),
      yes('bolezen', 'Osebje pozna postopek prijave bolezni in ravnanja ob njej'),
    ]),
    checklist('sl_alergeni', 'Preverjanje informacij o alergenih', 'Primerjaj sestavine in ponudbo za goste, tudi pijače. Preveri slovenske zahteve za pisno navedbo alergenov.', [
      yes('sestavine', 'Podatki o sestavinah in alergenih so posodobljeni'),
      yes('gostje', 'Zahtevane informacije so gostom ustrezno dostopne'),
      yes('navzkrizno', 'Upoštevani so postopki za preprečevanje navzkrižnega stika'),
    ], SI_ALLERGEN, 'Uredba (EU) 1169/2011; slovenska Uredba o informacijah o živilih, 3. člen.'),
    checklist('sl_toplotna_obdelava', 'Toplotna obdelava živila', 'Uporabi le, če je postopek del dejavnosti. Merilo, mesto meritve, čas in pogostost določi odgovorna oseba v načrtu.', [
      { key: 'serija', type: 'text', label: 'Jed ali serija', required: true, maxLength: 120 },
      { key: 'meritev', type: 'temperature', label: 'Izmerjena temperatura v določenem mestu', required: true },
      { key: 'cas', type: 'time', label: 'Čas meritve', required: true },
      yes('merilo', 'Meritev in po potrebi čas ustrezata merilu iz načrta'),
    ]),
    checklist('sl_ohlajanje_jedi', 'Ohlajanje pripravljenih jedi', 'Čas in temperaturo primerjaj z merili v načrtu. Datuma sta pomembna tudi pri prehodu čez polnoč.', [
      { key: 'serija', type: 'text', label: 'Jed ali serija', required: true, maxLength: 120 },
      { key: 'datum_zacetek', type: 'date', label: 'Datum začetne meritve', required: true },
      { key: 'cas_zacetek', type: 'time', label: 'Čas začetne meritve', required: true },
      { key: 'temp_zacetek', type: 'temperature', label: 'Začetna temperatura', required: true },
      { key: 'datum_konec', type: 'date', label: 'Datum končne meritve', required: true },
      { key: 'cas_konec', type: 'time', label: 'Čas končne meritve', required: true },
      { key: 'temp_konec', type: 'temperature', label: 'Končna temperatura', required: true },
      yes('merilo', 'Čas in temperature ustrezajo merilom v načrtu'),
    ]),
    checklist('sl_toplo_vzdrzevanje', 'Vzdrževanje jedi na toplem', 'Izmeri in primerjaj čas ter temperaturo z merili, ki veljajo za jed po načrtu obrata.', [
      { key: 'serija', type: 'text', label: 'Jed ali serija', required: true, maxLength: 120 },
      { key: 'temperatura', type: 'temperature', label: 'Izmerjena temperatura', required: true },
      { key: 'cas', type: 'time', label: 'Čas meritve', required: true },
      { key: 'trajanje', type: 'text', label: 'Trajanje vzdrževanja in po potrebi datum začetka', required: true, maxLength: 120 },
      yes('merilo', 'Čas in temperatura ustrezata merilom v načrtu'),
    ]),
    checklist('sl_pogrevanje', 'Pogrevanje jedi', 'Uporabi samo pri pogrevanju. Merilo in ukrepe določi glede na živilo in postopek.', [
      { key: 'serija', type: 'text', label: 'Jed ali serija', required: true, maxLength: 120 },
      { key: 'temperatura', type: 'temperature', label: 'Izmerjena temperatura', required: true },
      { key: 'cas', type: 'time', label: 'Čas meritve', required: true },
      yes('merilo', 'Pogrevanje ustreza merilom v načrtu'),
    ]),
    checklist('sl_dostava', 'Prevoz in dostava jedi', 'Preveri, če obrat prevaža živila. Čas, temperaturo in higienske pogoje določi glede na živilo in prevoz.', [
      { key: 'serija', type: 'text', label: 'Jed, pošiljka ali serija', required: true, maxLength: 120 },
      { key: 'odhod', type: 'time', label: 'Čas odhoda', required: true },
      { key: 'prevzem', type: 'time', label: 'Čas prevzema, če je znan' },
      { key: 'temperatura', type: 'temperature', label: 'Temperatura, če je določena meritev' },
      yes('pogoji', 'Pogoji prevoza so skladni z načrtom obrata'),
      yes('oprema', 'Vozilo in oprema so čisti in primerni'),
    ]),
    checklist('sl_termometer', 'Preverjanje termometra', 'Način, referenco, dovoljeno odstopanje in pogostost preverjanja določi obrat. To ni potrdilo o umerjanju.', [
      { key: 'naprava', type: 'text', label: 'Oznaka termometra', required: true, maxLength: 120 },
      { key: 'metoda', type: 'text', label: 'Način in uporabljena referenca', required: true, maxLength: 300 },
      { key: 'izmerjeno', type: 'temperature', label: 'Izmerjena temperatura', required: true },
      { key: 'referenca', type: 'temperature', label: 'Referenčna temperatura', required: true },
      yes('ustreznost', 'Rezultat ustreza merilu obrata'),
    ]),
    checklist('sl_odpadki', 'Ravnanje z odpadki in olji', 'Preveri lasten sistem in veljavne obveznosti glede ločevanja, predaje in dokumentacije; hramba je odvisna od vrste evidence.', [
      { key: 'vrsta', type: 'text', label: 'Vrsta odpadka ali olja', required: true, maxLength: 120 },
      yes('loceno', 'Odpadki so ustrezno ločeni in shranjeni'),
      yes('predaja', 'Predaja in potrebna dokazila so urejeni, kadar je to potrebno'),
    ]),
    checklist('sl_usposabljanje', 'Evidenca usposabljanja za živila', 'Zapiši vsebino in izvedbo usposabljanja. Ne vpisuj diagnoz ali drugih zdravstvenih podatkov.', [
      { key: 'vsebina', type: 'text', label: 'Vsebina in namen usposabljanja', required: true, maxLength: 300 },
      { key: 'izvajalec', type: 'text', label: 'Izvajalec', required: true, maxLength: 120 },
      { key: 'udelezenci', type: 'text', label: 'Udeleženci ali povezava na seznam udeležbe', required: true, maxLength: 300 },
      yes('razumevanje', 'Izvedba in razumevanje sta preverjena po postopku obrata'),
    ]),
    checklist('sl_umik_dogodek', 'Dogodek: umik ali odpoklic živila', 'Zapiši izvedene korake za posamezni dogodek. Ta obrazec ne pošilja obvestil organom ali kupcem.', [
      { key: 'zivilo', type: 'text', label: 'Živilo, serija in količina', required: true, maxLength: 300 },
      { key: 'razlog', type: 'text', label: 'Razlog in ugotovljeno tveganje', required: true, maxLength: 300 },
      { key: 'ukrepi', type: 'text', label: 'Izolacija, umik, obveščanje in nadaljnji ukrepi', required: true, maxLength: 1000 },
      yes('postopek', 'Obveščanje pristojnih in potrošnikov je obravnavano po dejanskih okoliščinah'),
    ], TRACE),
    checklist('sl_sezonski_zagon', 'Sezonski zagon kuhinje', 'Pred začetkom sezone ali po daljšem zaprtju preglej dejanske pogoje in izvedi potrebne ukrepe. Označeno ni dokaz o varnosti vode ali ustreznosti opreme.', [
      { key: 'obrat', type: 'text', label: 'Obrat ali območje pregleda', required: true, maxLength: 120 },
      yes('prostori', 'Prostori, površine in oprema so pregledani, očiščeni in po potrebi razkuženi'),
      yes('voda', 'Oskrba z vodo je preverjena po načrtu in obvestilih upravljavca'),
      yes('oprema', 'Hladilna in druga potrebna oprema ter termometri so preverjeni'),
      yes('zaloge', 'Zaloge, roki in zaščita pred škodljivci so pregledani'),
      yes('osebje', 'Osebje pozna naloge in aktualna navodila'),
      yes('merilo', 'Ugotovljene pomanjkljivosti so odpravljene ali je varen začetek preprečen'),
    ], HYGIENE, 'Uredba (ES) 852/2004, člen 5 in priloga II; preveri veljavne podrobnejše zahteve.'),
    checklist('sl_teren_priprava', 'Terenski dogodek: priprava lokacije', 'Izpolni pred pripravo ali strežbo na posamezni lokaciji. Neuporabno označi le, ko zahteva za dejansko dejavnost ne pride v poštev; pred začetkom odpravi pomanjkljivosti.', [
      { key: 'dogodek', type: 'text', label: 'Dogodek in lokacija', required: true, maxLength: 300 },
      { key: 'odgovorni', type: 'text', label: 'Odgovorna oseba in dogovorjene odgovornosti', required: true, maxLength: 300 },
      yes('voda', 'Zagotovljena je primerna oskrba z vodo za predvideno uporabo'),
      yes('roke', 'Na voljo so primerna sredstva za higienično umivanje in sušenje rok ter sanitarije'),
      yes('oprema', 'Površine in oprema so primerne, čiste in po potrebi razkužene'),
      yes('zascita', 'Živila so zaščitena pred kontaminacijo, škodljivci in vremenskimi vplivi'),
      yes('hlajenje', 'Za potrebna živila so zagotovljeni pogoji hranjenja in merjenja'),
      yes('odpadki', 'Urejeno je varno zbiranje odpadkov in odvajanje odpadne vode'),
      yes('alergeni', 'Podatki o alergenih in preprečevanje navzkrižnega stika so urejeni'),
      yes('merilo', 'Pogoji dovoljujejo varno izvedbo načrtovane dejavnosti'),
    ], HYGIENE, 'Uredba (ES) 852/2004, priloga II, zlasti poglavje III, kadar se uporablja; preveri posamezni prostor in dejavnost.'),
    checklist('sl_teren_prevoz', 'Terenski dogodek: odhod in prihod živil', 'Pošiljko poveži z dogodkom; za posamezne vrste živil zapiši meritve po načrtu. Vpiši tudi datum, kadar prevoz prečka polnoč. Ta evidenca ne določa varnih časov ali temperatur.', [
      { key: 'dogodek', type: 'text', label: 'Dogodek in lokacija', required: true, maxLength: 300 },
      { key: 'serija', type: 'text', label: 'Živilo, serija ali oznaka pošiljke', required: true, maxLength: 300 },
      { key: 'odhod', type: 'text', label: 'Datum in čas odhoda', required: true, maxLength: 120 },
      { key: 'prihod', type: 'text', label: 'Datum in čas prihoda', required: true, maxLength: 120 },
      { key: 'temp_odhod', type: 'temperature', label: 'Temperatura ob odhodu, kadar je meritev določena' },
      { key: 'temp_prihod', type: 'temperature', label: 'Temperatura ob prihodu, kadar je meritev določena' },
      yes('zascita', 'Embalaža, ločevanje in zaščita živil so ustrezni'),
      yes('oprema', 'Vozilo in oprema ustrezata načrtu'),
      yes('merilo', 'Čas in potrebne meritve ustrezajo merilom za pošiljko'),
    ], HYGIENE, 'Uredba (ES) 852/2004, priloga II, poglavje IV in druge uporabne določbe.'),
    checklist('sl_teren_spremljanje', 'Terenski dogodek: spremljanje živila', 'Za posamezno živilo, serijo in točko primerjaj čas in meritve z načrtom. Ob več potrebnih meritvah naredi več zapisov.', [
      { key: 'dogodek', type: 'text', label: 'Dogodek in lokacija', required: true, maxLength: 300 },
      { key: 'serija', type: 'text', label: 'Jed ali serija', required: true, maxLength: 300 },
      { key: 'postopek', type: 'text', label: 'Postopek in mesto spremljanja ali meritve', required: true, maxLength: 300 },
      { key: 'datum', type: 'date', label: 'Datum spremljanja', required: true },
      { key: 'cas', type: 'time', label: 'Čas spremljanja', required: true },
      { key: 'temperatura', type: 'temperature', label: 'Temperatura, kadar je potrebna' },
      { key: 'trajanje', type: 'text', label: 'Trajanje ali druga opažanja, kadar so pomembna', maxLength: 300 },
      yes('locitev', 'Živilo je ustrezno zaščiteno in ločeno'),
      yes('merilo', 'Spremljanje in potrebne meritve ustrezajo merilom iz načrta'),
    ], HYGIENE, 'Uredba (ES) 852/2004, člen 5 in priloga II; konkretna merila določi obrat.'),
    checklist('sl_sezonski_zakljucek', 'Sezonska zaustavitev kuhinje', 'Ob koncu sezone evidentiraj dejansko ravnanje. Varnosti zalog in opreme za naslednjo sezono zapis sam ne potrjuje.', [
      { key: 'obrat', type: 'text', label: 'Obrat ali območje', required: true, maxLength: 120 },
      { key: 'zaloge', type: 'text', label: 'Ravnanje z živili in zalogami', required: true, maxLength: 1000 },
      yes('zivila', 'Živila in zaloge so obravnavani po načrtu in dejanskih pogojih'),
      yes('ciscenje', 'Čiščenje in po potrebi razkuževanje sta izvedena po načrtu'),
      yes('oprema', 'Oprema je varno zaustavljena oziroma vzdrževana po navodilih'),
      yes('skodljivci', 'Prostori in zaloge so zaščiteni pred škodljivci'),
      yes('merilo', 'Odstopanja in potrebni nadaljnji ukrepi so obravnavani in zabeleženi'),
    ], HYGIENE, 'Uredba (ES) 852/2004, člen 5 in priloga II; preveri pogoje svojega obrata.'),
    checklist('sl_teren_zakljucek', 'Terenski dogodek: zaključek in ostanki', 'Po dogodku zabeleži dejansko ravnanje z živili in opremo. Varnosti ostankov ne predpostavljaj; nadaljnjo uporabo določi po načrtu in konkretnih okoliščinah.', [
      { key: 'dogodek', type: 'text', label: 'Dogodek in lokacija', required: true, maxLength: 300 },
      { key: 'ostanki', type: 'text', label: 'Živila ali serije in dejansko ravnanje z ostanki', required: true, maxLength: 1000 },
      yes('zivila', 'Preostala živila so obravnavana po načrtu in dejanskih razmerah'),
      yes('ciscenje', 'Oprema je očiščena oziroma varno pripravljena za čiščenje'),
      yes('odpadki', 'Odpadki in odpadna voda so ustrezno odstranjeni'),
      yes('merilo', 'Odstopanja in izvedeni ukrepi so obravnavani in zabeleženi'),
    ]),
    checklist('sl_voda', 'Voda in oskrba', 'Preveri glede na vir oskrbe in navodila upravljavca; podrobnosti določi po tveganju.', [
      yes('pitna', 'Za predvideno uporabo je zagotovljena ustrezna pitna voda'),
      yes('obvestila', 'Upoštevana so veljavna obvestila upravljavca ali pristojnega organa'),
    ]),
  ],
  furtherReading: [
    { title: 'Uredba (ES) 852/2004 o higieni živil', url: HYGIENE },
    { title: 'Registracija živilskega obrata – UVHVVR', url: 'https://www.gov.si/zbirke/storitve/registracija-zivilskega-obrata/' },
    { title: 'Priprava in dostava jedi (catering) – SPOT', url: 'https://spot.gov.si/sl/dejavnosti-in-poklici/dejavnosti/obrat-za-pripravo-in-dostavo-jedi-catering' },
    { title: 'Uredba (EU) 1169/2011 o informacijah o živilih', url: ALLERGEN },
    { title: 'Slovenski Zakon o varni hrani in krmi – PISRS', url: 'https://pisrs.si/pregledPredpisa?id=ZAKO9179' },
    { title: 'Alergeni v nepredpakiranih živilih – PISRS, 3. člen', url: SI_ALLERGEN },
  ],
};
