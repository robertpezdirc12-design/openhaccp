/** Slovenian labels for the human-readable Art. 15 PDF. The machine-readable JSON keeps its established keys. */
const sections: Record<string, string> = {
  'Stammdaten': 'Osnovni podatki', 'Weitere Angaben': 'Dodatni podatki', 'Einwilligungen': 'Soglasja',
  'Aufgaben': 'Opravila', 'Nachweise': 'Dokazila', 'Kontrollen': 'Kontrole', 'Zugang': 'Račun',
  'E-Mails': 'E-pošta', 'Benachrichtigungen (Einstellungen)': 'Obvestila (nastavitve)',
  'Benachrichtigungen (gesendet)': 'Obvestila (poslana)', 'Dateien': 'Datoteke', 'Protokoll': 'Dnevnik',
};
const fields: Record<string, string> = {
  'Art': 'Vrsta', 'Vorname': 'Ime', 'Nachname': 'Priimek', 'Firma': 'Podjetje', 'Geburtsdatum': 'Datum rojstva',
  'E-Mail': 'E-pošta', 'Telefon': 'Telefon', 'Straße': 'Ulica', 'PLZ': 'Poštna številka', 'Ort': 'Kraj', 'Land': 'Država',
  'Notiz': 'Opomba', 'Status': 'Stanje', 'Erfasst am': 'Vneseno', 'Löschsperre': 'Prepoved izbrisa',
  'Im Team': 'V ekipi', 'Aktiv im Team': 'Aktiven v ekipi', 'Küchenrolle': 'Vloga v kuhinji', 'Initialen': 'Začetnice',
  'Bevorzugte Sprache': 'Prednostni jezik', 'Beschäftigt ab': 'Zaposlen od', 'Beschäftigt bis': 'Zaposlen do', 'PIN gesetzt': 'PIN nastavljen',
  'Zweck': 'Namen', 'Quelle': 'Vir', 'Text': 'Besedilo', 'Erteilt': 'Dodeljeno', 'Widerrufen': 'Preklicano',
  'Aufgabe': 'Opravilo', 'Fällig': 'Zapade', 'Erledigt': 'Opravljeno', 'Angelegt': 'Ustvarjeno',
  'Datum': 'Datum', 'Nächste Fälligkeit': 'Naslednja zapadlost', 'Aussteller': 'Izdajatelj', 'Themen': 'Teme',
  'Dauer (Minuten)': 'Trajanje (minute)', 'Befreit': 'Oproščen', 'Datei': 'Datoteka', 'Unterschrift': 'Podpis',
  'Nummer': 'Številka', 'Kontrolle': 'Kontrola', 'Gerät': 'Naprava', 'Zeitpunkt': 'Čas', 'Ergebnis': 'Rezultat', 'Nachgetragen': 'Vneseno pozno',
  'Name': 'Ime', 'Rollen': 'Vloge', 'Betreff': 'Zadeva', 'An': 'Za', 'Gesendet': 'Poslano',
  'Eingeschaltet': 'Omogočeno', 'Geändert': 'Spremenjeno', 'Erstellt': 'Ustvarjeno', 'Hochgeladen': 'Naloženo', 'Ersetzt': 'Zamenjano',
  'Zeit': 'Čas', 'Aktion': 'Dejanje', 'Von': 'Od', 'Änderung': 'Sprememba',
};

/** Translate only system-defined headings and generated yes/no values, never custom labels or free text. */
export function privacySectionsSl(input: [string, Record<string, unknown>[]][]): [string, Record<string, unknown>[]][] {
  return input.map(([section, rows]) => [sections[section] ?? section, rows.map((row) => {
    if (section === 'Weitere Angaben') return { ...row };
    return Object.fromEntries(Object.entries(row).map(([key, value]) => {
      const generatedBoolean = (section === 'Stammdaten' && key === 'PIN gesetzt') ||
        (section === 'Nachweise' && ['Befreit', 'Datei', 'Unterschrift'].includes(key)) ||
        (section === 'Kontrollen' && key === 'Nachgetragen');
      const booleanField = (section === 'Stammdaten' && ['Im Team', 'Aktiv im Team'].includes(key)) ||
        (section === 'Benachrichtigungen (Einstellungen)' && key === 'Eingeschaltet');
      const translatedValue = generatedBoolean && value === 'ja' ? 'da' : generatedBoolean && value === 'nein' ? 'ne'
        : booleanField && typeof value === 'boolean' ? (value ? 'da' : 'ne') : value;
      return [fields[key] ?? key, translatedValue];
    }));
  })]);
}
