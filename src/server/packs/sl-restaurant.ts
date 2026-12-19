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
  key: 'sl_restaurant', version: '2026.12.2', label: 'Slovenija: restavracija ali bar (osnutek)',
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
    checklist('sl_voda', 'Voda in oskrba', 'Preveri glede na vir oskrbe in navodila upravljavca; podrobnosti določi po tveganju.', [
      yes('pitna', 'Za predvideno uporabo je zagotovljena ustrezna pitna voda'),
      yes('obvestila', 'Upoštevana so veljavna obvestila upravljavca ali pristojnega organa'),
    ]),
  ],
  furtherReading: [
    { title: 'Uredba (ES) 852/2004 o higieni živil', url: HYGIENE },
    { title: 'Registracija živilskega obrata – UVHVVR', url: 'https://www.gov.si/zbirke/storitve/registracija-zivilskega-obrata/' },
    { title: 'Uredba (EU) 1169/2011 o informacijah o živilih', url: ALLERGEN },
    { title: 'Slovenski Zakon o varni hrani in krmi – PISRS', url: 'https://pisrs.si/pregledPredpisa?id=ZAKO9179' },
    { title: 'Alergeni v nepredpakiranih živilih – PISRS, 3. člen', url: SI_ALLERGEN },
  ],
};
