/** Reference material for Slovenian catering; links to related editable templates are not evidence of compliance. */
export const SLOVENIAN_CATERING_BASICS = [
  {
    key: 'registration',
    sources: [{ label: 'UVHVVR', url: 'https://www.gov.si/zbirke/storitve/registracija-zivilskega-obrata/' }],
    templateKeys: [],
  },
  {
    key: 'hygiene',
    sources: [{ label: '852/2004', url: 'https://eur-lex.europa.eu/legal-content/SL/TXT/?uri=CELEX:32004R0852' }],
    templateKeys: ['sl_ciscenje', 'sl_skodljivci', 'sl_osebje', 'sl_usposabljanje', 'sl_sezonski_zagon', 'sl_sezonski_zakljucek', 'sl_teren_priprava', 'sl_teren_spremljanje', 'sl_teren_zakljucek'],
  },
  {
    key: 'haccp',
    sources: [{ label: '852/2004 · 5', url: 'https://eur-lex.europa.eu/legal-content/SL/TXT/?uri=CELEX:32004R0852' }],
    templateKeys: [],
  },
  {
    key: 'traceability',
    sources: [{ label: '178/2002 · 18–19', url: 'https://eur-lex.europa.eu/legal-content/SL/TXT/?uri=CELEX:32002R0178' }],
    templateKeys: ['sl_prevzem', 'sl_sledljivost', 'sl_umik_dogodek', 'sl_teren_prevoz'],
  },
  {
    key: 'allergens',
    sources: [
      { label: '1169/2011', url: 'https://eur-lex.europa.eu/legal-content/SL/TXT/?uri=CELEX:32011R1169' },
      { label: 'PISRS · 3', url: 'https://pisrs.si/Pis.web/pregledPredpisa?id=URED6495' },
    ],
    templateKeys: ['sl_alergeni'],
  },
] as const;
