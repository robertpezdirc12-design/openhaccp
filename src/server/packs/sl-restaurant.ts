import type { Pack, PackTemplate } from './types.ts';

// Starting points, not a legally approved HACCP plan. No numeric limit here is represented as statutory.
const HYGIENE = 'https://eur-lex.europa.eu/legal-content/SL/LSU/?uri=CELEX:32004R0852';
const TRACE = 'https://eur-lex.europa.eu/legal-content/SL/TXT/?uri=CELEX:32002R0178';
const ALLERGEN = 'https://eur-lex.europa.eu/legal-content/SL/TXT/?uri=CELEX:32011R1169';
const yes = (key: string, label: string) => ({ key, type: 'yes_no' as const, label, required: true, expected: true, allowNa: true });
const action = [{ key: 'odpravljeno', label: 'Odstopanje sem odpravil/a in obvestil/a odgovorno osebo' }];
const checklist = (key: string, name: string, intro: string, fields: PackTemplate['definition']['fields'], sourceUrl = HYGIENE): PackTemplate => ({
  key, name, category: 'checklist', scope: 'organization', schedule: { kind: 'on_demand' }, retentionYears: 2,
  definition: { schema: 1, intro, fields, rules: [], correctiveActions: action, legalBasis: 'Preveri ustreznost za svoj obrat; vir je naveden za orientacijo.', sourceUrl },
});

/** Explicit opt-in; never replaces existing templates, values, profiles or the German trade pack. */
export const slRestaurantPack: Pack = {
  key: 'sl_restaurant', version: '2026.12.1', label: 'Slovenija: restavracija ali bar (osnutek)',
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
    checklist('sl_alergeni', 'Preverjanje informacij o alergenih', 'Primerjaj aktualne sestavine in podatke za goste; preveri tudi pijače.', [
      yes('sestavine', 'Podatki o sestavinah in alergenih so posodobljeni'),
      yes('gostje', 'Zahtevane informacije so gostom ustrezno dostopne'),
      yes('navzkrizno', 'Upoštevani so postopki za preprečevanje navzkrižnega stika'),
    ], ALLERGEN),
    checklist('sl_voda', 'Voda in oskrba', 'Preveri glede na vir oskrbe in navodila upravljavca; podrobnosti določi po tveganju.', [
      yes('pitna', 'Za predvideno uporabo je zagotovljena ustrezna pitna voda'),
      yes('obvestila', 'Upoštevana so veljavna obvestila upravljavca ali pristojnega organa'),
    ]),
  ],
  furtherReading: [
    { title: 'Uredba (ES) 852/2004 o higieni živil', url: HYGIENE },
    { title: 'Registracija živilskega obrata – UVHVVR', url: 'https://www.gov.si/zbirke/storitve/registracija-zivilskega-obrata/' },
    { title: 'Uredba (EU) 1169/2011 o informacijah o živilih', url: ALLERGEN },
  ],
};
