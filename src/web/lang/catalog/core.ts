/**
 * Interface texts of the foundation (lane F0): the language switch and the proof texts. One catalog file per lane
 * (design.md of suite-landing-mcp-english, §4): core (F0), shell (L3), haccp (L4), agents (L2). Keys are prefixed
 * with the lane's area so they never collide; {name} placeholders stay in every language.
 */
const de = {
  'lang.switch.label': 'Sprache: {name}. Wechseln zu {other}',
  'app.unavailable.title': '{brand} ist gerade nicht erreichbar.',
  'app.unavailable.detail': 'Der Server antwortet nicht. Versuche es gleich noch einmal.',
  'app.unavailable.retry': 'Erneut versuchen',
  'auth.signIn.title': 'Anmelden',
  'shell.signOut': 'Abmelden',
  'legal.operatedBy': '{brand} wird betrieben von {operator}.',
  'legal.nav': 'Rechtliches',
  'legal.imprint': 'Impressum',
  'legal.privacy': 'Datenschutz',
  'legal.source': 'Quellcode (AGPL-3.0)',
  'legal.sourceArchive': 'Quellcode dieser Version',
} as const;

const en: Record<keyof typeof de, string> = {
  'lang.switch.label': 'Language: {name}. Switch to {other}',
  'app.unavailable.title': '{brand} is unavailable right now.',
  'app.unavailable.detail': 'The server is not responding. Please try again in a moment.',
  'app.unavailable.retry': 'Try again',
  'auth.signIn.title': 'Sign in',
  'shell.signOut': 'Sign out',
  'legal.operatedBy': '{brand} is operated by {operator}.',
  'legal.nav': 'Legal',
  'legal.imprint': 'Legal notice',
  'legal.privacy': 'Privacy',
  'legal.source': 'Source code (AGPL-3.0)',
  'legal.sourceArchive': 'Source code of this version',
};

const sl: Record<keyof typeof de, string> = {
  'lang.switch.label': 'Jezik: {name}. Preklopi na {other}',
  'app.unavailable.title': '{brand} trenutno ni dosegljiv.',
  'app.unavailable.detail': 'Strežnik se ne odziva. Poskusi znova čez nekaj trenutkov.',
  'app.unavailable.retry': 'Poskusi znova',
  'auth.signIn.title': 'Prijava',
  'shell.signOut': 'Odjava',
  'legal.operatedBy': '{brand} upravlja {operator}.',
  'legal.nav': 'Pravno',
  'legal.imprint': 'Pravna obvestila',
  'legal.privacy': 'Zasebnost',
  'legal.source': 'Izvorna koda (AGPL-3.0)',
  'legal.sourceArchive': 'Izvorna koda te različice',
};

export const core = { de, en, sl };
