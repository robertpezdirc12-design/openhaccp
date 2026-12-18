import { useState, type ReactNode } from 'react';
import { ClipboardCheck, Save, Thermometer } from 'lucide-react';
import { Navigate } from 'react-router';
import type { Me } from '../../shared/auth.ts';
import { PageHead } from '../components/PageHead.tsx';
import { BigAction, CheckTile, DayStrip, DeviationNote, DueBadge, EmptyState, SignOff, StatusPill, TemperatureInput, YesNo, type CheckStatus, type Deviation, type SignOffValue } from '../components/kit/index.ts';
import { useUiLang } from '../lang/index.ts';
import { useTitle } from '../lib/useTitle.ts';

/** Fixed clock for the examples, so the page looks the same on every visit and in screenshots. */
const at = (h: number, m = 0) => {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
};
const NOW = at(14, 10);
const DAY: { id: string; title: string; due: Date; status: CheckStatus }[] = [
  { id: 'a', title: 'Wareneingang Molkerei', due: at(7), status: 'ok' },
  { id: 'b', title: 'Kühlraum 1', due: at(8), status: 'ok' },
  { id: 'c', title: 'Tiefkühler', due: at(8, 5), status: 'ok' },
  { id: 'd', title: 'Frittieröl', due: at(11), status: 'deviation' },
  { id: 'e', title: 'Reinigung Arbeitsflächen', due: at(12), status: 'done' },
  { id: 'f', title: 'Kühlraum 1', due: at(13, 30), status: 'overdue' },
  { id: 'g', title: 'Kerntemperatur Hähnchen', due: at(14, 30), status: 'open' },
  { id: 'h', title: 'Kühlraum 1', due: at(18), status: 'open' },
  { id: 'i', title: 'Reinigung Küche', due: at(22), status: 'open' },
];


const DESIGN_SL: Record<string, string> = {
  "Gestaltung": "Oblikovanje",
  "Wareneingang Molkerei": "Prejem mlečnih izdelkov",
  "Kühlraum 1": "Hladilnica 1",
  "Tiefkühler": "Zamrzovalnik",
  "Frittieröl": "Olje za cvrtje",
  "Reinigung Arbeitsflächen": "Čiščenje delovnih površin",
  "Kerntemperatur Hähnchen": "Temperatura sredice piščanca",
  "Reinigung Küche": "Čiščenje kuhinje",
  "Fraßspuren am Mehlsack, Lager 2": "Sledi glodanja na vreči moke, skladišče 2",
  "Kühlraum 1 zeigte 9 °C, Tür stand offen.": "Hladilnica 1 je kazala 9 °C, vrata so bila odprta.",
  "Die Bausteine für Kontrollseiten, jeweils in ihren Zuständen. Alle Werte hier sind Beispiele. Quelle: src/web/components/kit/, Regeln: DESIGN.md.": "Gradniki strani za kontrole v različnih stanjih. Vse vrednosti so primeri. Vir: src/web/components/kit/, pravila: DESIGN.md.",
  "Die Kontrollen des Tages als Abschnitte auf der Schiene, nach Uhrzeit. Kompakt für den Seitenkopf; antippen öffnet die Kontrolle.": "Današnje kontrole kot časovno razvrščeni odseki na letvi. Strnjeno za glavo strani; dotik odpre kontrolo.",
  "Eine fällige Kontrolle als Bon. Die ganze Fläche ist der Knopf. Erledigte Bons bleiben stehen und bekommen ihren Stempel.": "Zapadla kontrola kot listek. Celotna površina je gumb. Opravljeni listki ostanejo vidni in dobijo žig.",
  "Kombidämpfer": "Konvektomat",
  "Fleisch und Wurst": "Meso in klobase",
  "Fritteuse links": "Levi cvrtnik",
  "Lager": "Skladišče",
  "Große Eingabe für den Ziffernblock, Einheit und Grenzwert immer sichtbar. ± wechselt das Vorzeichen, weil vielen Handy-Ziffernblöcken das Minus fehlt.": "Veliko vnosno polje za številčnico; enota in omejitev sta vedno vidni. ± spremeni predznak, ker na številčnicah številnih telefonov ni minusa.",
  "Kühlraum 1 (zu warm)": "Hladilnica 1 (pretopla)",
  "Zwei große Antworten; die Begründung erscheint nur bei der Antwort, die eine braucht.": "Dva velika odgovora; obrazložitev se prikaže samo pri odgovoru, ki jo potrebuje.",
  "Arbeitsflächen gereinigt und desinfiziert?": "Ali so delovne površine očiščene in razkužene?",
  "Schädlingsbefall bemerkt?": "Ali so opaženi škodljivci?",
  "Was und wo?": "Kaj in kje?",
  "Was war nicht in Ordnung, was wurde getan: beides Pflicht, beides liest die Kontrolle.": "Kaj ni bilo v redu in kaj je bilo storjeno: oboje je obvezno in vidno pri pregledu.",
  "Bitte schreib auf, was Du getan hast.": "Zapiši, kaj si storil.",
  "Name oder Kürzel ist Pflicht, die Unterschrift auf Wunsch (SignaturePad).": "Ime ali začetnice so obvezni, podpis je neobvezen (SignaturePad).",
  "Der Daumenknopf: einer pro Bildschirm, volle Breite, mindestens 64 px hoch.": "Velik gumb za palec: eden na zaslon, polna širina in višina najmanj 64 px.",
  "Kühlraum 1 · 4,5 °C": "Hladilnica 1 · 4,5 °C",
  "Kontrolle speichern": "Shrani kontrolo",
  "Nochmal messen": "Znova izmeri",
  "Abweichung erfassen": "Evidentiraj odstopanje",
  "StatusPill und DueBadge": "StatusPill in DueBadge",
  "Status immer mit Symbol und Wort. Fälligkeit in Worten mit Uhrzeit.": "Stanje vedno s simbolom in besedo. Zapadlost z besedami in uro.",
  "Sagt, wofür die leere Liste da ist, und nennt den einen Schritt, der sie füllt.": "Pojasni namen praznega seznama in navede korak, s katerim ga napolnimo.",
  "Noch keine Kontrollen geplant": "Nobena kontrola še ni načrtovana",
  "Ersten Kontrollplan anlegen": "Ustvari prvi načrt kontrol",
  "Lege fest, was wann geprüft wird, zum Beispiel die Kühlung zweimal am Tag. Danach erscheinen die Kontrollen hier als Bons.": "Določi, kaj in kdaj preverjati, na primer hlajenje dvakrat na dan. Kontrole se nato tu prikažejo kot listki.",
  "Farben": "Barve",
  "Aus src/web/styles/tokens.css. Rot nur für Abweichungen, Bernstein für Überfälliges, Grün für In Ordnung.": "Iz src/web/styles/tokens.css. Rdeča samo za odstopanja, jantarna za zamude, zelena za stanje v redu."
};

/** Reference for feature builders and reviewers: every kit component in its states. Admins only; linked from the settings. */
export function Design({ me }: { me: Me }) {
  const { lang } = useUiLang();
  const tr = (value: string) => lang === 'sl' ? (DESIGN_SL[value] ?? value) : value;
  useTitle(tr('Gestaltung'));
  const [cold, setCold] = useState('4,5');
  const [warm, setWarm] = useState('9');
  const [core, setCore] = useState('');
  const [freezer, setFreezer] = useState('-18');
  const [clean, setClean] = useState<boolean | null>(null);
  const [pest, setPest] = useState<boolean | null>(true);
  const [pestReason, setPestReason] = useState(() => tr('Fraßspuren am Mehlsack, Lager 2'));
  const [sign, setSign] = useState<SignOffValue>({ name: 'MK', signature: null });
  const [dev, setDev] = useState<Deviation>({ problem: tr('Kühlraum 1 zeigte 9 °C, Tür stand offen.'), action: '' });
  const [busy, setBusy] = useState(false);
  if (!me.roles.includes('Inhaber:in')) return <Navigate to="/" replace />;

  return (
    <div className="page">
      <PageHead title={tr("Gestaltung")} intro={tr("Die Bausteine für Kontrollseiten, jeweils in ihren Zuständen. Alle Werte hier sind Beispiele. Quelle: src/web/components/kit/, Regeln: DESIGN.md.")} />

      <Spec name="DayStrip" note={tr("Die Kontrollen des Tages als Abschnitte auf der Schiene, nach Uhrzeit. Kompakt für den Seitenkopf; antippen öffnet die Kontrolle.")}>
        <DayStrip items={DAY.map((item) => ({ ...item, title: tr(item.title) }))} onSelect={() => undefined} />
      </Spec>

      <Spec name="CheckTile" note={tr("Eine fällige Kontrolle als Bon. Die ganze Fläche ist der Knopf. Erledigte Bons bleiben stehen und bekommen ihren Stempel.")}>
        <div className="design-tiles">
          <CheckTile title={tr("Kerntemperatur Hähnchen")} place={tr("Kombidämpfer")} due={at(14, 30)} now={NOW} status="open" onOpen={() => undefined} />
          <CheckTile title={tr("Kühlraum 1")} place={tr("Fleisch und Wurst")} due={at(13, 30)} now={NOW} status="overdue" onOpen={() => undefined} />
          <CheckTile title={tr("Frittieröl")} place={tr("Fritteuse links")} due={at(11)} now={NOW} status="deviation" result="TPM 27 %" onOpen={() => undefined} />
          <CheckTile title={tr("Tiefkühler")} place={tr("Lager")} due={at(8, 5)} now={NOW} status="ok" result="-19 °C" onOpen={() => undefined} />
          <CheckTile title={tr("Reinigung Arbeitsflächen")} due={at(12)} now={NOW} status="done" onOpen={() => undefined} />
        </div>
      </Spec>

      <Spec name="TemperatureInput" note={tr("Große Eingabe für den Ziffernblock, Einheit und Grenzwert immer sichtbar. ± wechselt das Vorzeichen, weil vielen Handy-Ziffernblöcken das Minus fehlt.")}>
        <div className="design-grid">
          <TemperatureInput label={tr("Kühlraum 1")} value={cold} onChange={setCold} max={7} />
          <TemperatureInput label={tr("Kühlraum 1 (zu warm)")} value={warm} onChange={setWarm} max={7} />
          <TemperatureInput label={tr("Kerntemperatur Hähnchen")} value={core} onChange={setCore} min={72} />
          <TemperatureInput label={tr("Tiefkühler")} value={freezer} onChange={setFreezer} max={-18} />
        </div>
      </Spec>

      <Spec name="YesNo" note={tr("Zwei große Antworten; die Begründung erscheint nur bei der Antwort, die eine braucht.")}>
        <div className="design-grid">
          <YesNo question={tr("Arbeitsflächen gereinigt und desinfiziert?")} value={clean} onChange={setClean} />
          <YesNo question={tr("Schädlingsbefall bemerkt?")} value={pest} onChange={setPest} reasonOn reason={pestReason} onReasonChange={setPestReason} reasonLabel={tr("Was und wo?")} />
        </div>
      </Spec>

      <Spec name="DeviationNote" note={tr("Was war nicht in Ordnung, was wurde getan: beides Pflicht, beides liest die Kontrolle.")}>
        <div className="design-narrow">
          <DeviationNote value={dev} onChange={setDev} measured="9 °C" errors={dev.action ? undefined : { action: tr('Bitte schreib auf, was Du getan hast.') }} />
        </div>
      </Spec>

      <Spec name="SignOff" note={tr("Name oder Kürzel ist Pflicht, die Unterschrift auf Wunsch (SignaturePad).")}>
        <div className="design-narrow">
          <SignOff value={sign} onChange={setSign} withSignature />
        </div>
      </Spec>

      <Spec name="BigAction" note={tr("Der Daumenknopf: einer pro Bildschirm, volle Breite, mindestens 64 px hoch.")}>
        <div className="design-grid">
          <BigAction icon={Save} sub={tr("Kühlraum 1 · 4,5 °C")} busy={busy} onClick={() => { setBusy(true); setTimeout(() => setBusy(false), 1200); }}>{tr("Kontrolle speichern")}</BigAction>
          <BigAction tone="secondary" icon={Thermometer}>{tr("Nochmal messen")}</BigAction>
          <BigAction tone="danger">{tr("Abweichung erfassen")}</BigAction>
          <BigAction disabled>{tr("Kontrolle speichern")}</BigAction>
        </div>
      </Spec>

      <Spec name={tr("StatusPill und DueBadge")} note={tr("Status immer mit Symbol und Wort. Fälligkeit in Worten mit Uhrzeit.")}>
        <div className="design-row">
          {(['open', 'overdue', 'ok', 'deviation', 'done'] as const).map((s) => <StatusPill key={s} status={s} />)}
        </div>
        <div className="design-row">
          <DueBadge due={at(14, 30)} now={NOW} />
          <DueBadge due={at(18)} now={NOW} />
          <DueBadge due={at(13, 30)} now={NOW} />
        </div>
      </Spec>

      <Spec name="EmptyState" note={tr("Sagt, wofür die leere Liste da ist, und nennt den einen Schritt, der sie füllt.")}>
        <EmptyState icon={ClipboardCheck} title={tr("Noch keine Kontrollen geplant")} action={<button className="btn btn-primary">{tr("Ersten Kontrollplan anlegen")}</button>}>
          {tr("Lege fest, was wann geprüft wird, zum Beispiel die Kühlung zweimal am Tag. Danach erscheinen die Kontrollen hier als Bons.")}
        </EmptyState>
      </Spec>

      <Spec name={tr("Farben")} note={tr("Aus src/web/styles/tokens.css. Rot nur für Abweichungen, Bernstein für Überfälliges, Grün für In Ordnung.")}>
        <ul className="design-swatches">
          {['rail', 'accent', 'ground', 'paper', 'ink', 'ink-2', 'line-strong', 'ok', 'warn', 'danger'].map((t) => (
            <li key={t}><span style={{ background: `var(--${t})` }} />--{t}</li>
          ))}
        </ul>
      </Spec>
    </div>
  );
}

function Spec({ name, note, children }: { name: string; note: string; children: ReactNode }) {
  const id = `spec-${name.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <section className="design-spec" aria-labelledby={id}>
      <header>
        <h2 id={id}>{name}</h2>
        <p>{note}</p>
      </header>
      <div className="design-stage">{children}</div>
    </section>
  );
}
