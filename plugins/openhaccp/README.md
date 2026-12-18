# OpenHACCP za Claude Code

Vtičnik poveže Claude Code z obratom OpenHACCP prek MCP. Enkrat se prijaviš v brskalniku (OAuth); pomočnik nato vidi in lahko stori natanko to, kar lahko ti, nikoli več.

- Namesti z `/plugin marketplace add krautdawg/openhaccp` in `/plugin install openhaccp@openhaccp`. Na poziv vnesi naslov namestitve brez `/mcp`, nato pod `/mcp` → `openhaccp` opravi prijavo. Podrobnosti: [vtičnik Claude](../../README.md#vtičnik-claude).
- Naslov je obvezna možnost `instance_url` brez privzete vrednosti, zato se vtičnik ne poveže z nenamerno izbrano namestitvijo. Spremeniš ga z `/plugin configure openhaccp@openhaccp`.
- Za preizkus: `https://haccp.saas-killer.de`, javna predstavitev z izmišljenim obratom. Vanjo ne vnašaj resničnih podatkov.

## Naloge

| Veščina | Naloga |
|---|---|
| `openhaccp` | Osnovna pravila: kdo si, imena orodij in česa pomočnik nikoli ne počne |
| `tagesstand` | Današnje zapadle in zamujene kontrole, odprta odstopanja, alarmi, pomanjkljivosti in zapadla dokazila |
| `kontrolle-erfassen` | Kontrola po nareku (»Hladilnik 1 ima 4 stopinje«); ob prekoračeni omejitvi vpraša za takojšnji ukrep |
| `kontrolle-vorbereiten` | Priprava na inšpekcijo: vrzeli, odstopanja in pomanjkljivosti, poučitve, preverjanje verige in PDF |
| `wochenrueckblick` | Tedenski pregled s številkami, posebnostmi in odprtimi točkami |
| `betrieb-einrichten` | Nastavitev obrata iz paketa: vrsta obrata, naprave, dnevi zaprtja in ekipa |

Pomočnik nikoli ne izmišljuje ali ocenjuje vrednosti, ne vnaša podatkov za pretekle dni, ne izmišljuje ukrepov, ne spreminja ali briše vnosov (popravek je nov vnos z razlogom) in ne upravlja računov, vlog, žetonov ali povezav za pregled. Vnaša samo to, kar si pravkar izmeril ali opazil oziroma kar je posredoval senzor.

## Odvzem dostopa

V OpenHACCP izberi **Nastavitve → Pomočniki → Prekini**. Naslednji klic takoj dobi 401. Tam vidiš tudi vse klice pomočnika. Vtičnik odstraniš z `/plugin uninstall openhaccp@openhaccp`.

## Zasebnost

Vtičnik ne vsebuje kode, ki bi se izvajala na tvojem računalniku, in ne shranjuje podatkov ali žetona v datoteko. Claude Code posreduje samo naslov, ki si ga vnesel: `<instance_url>/mcp`. Prijavo OAuth Claude Code hrani v svoji shrambi poverilnic. Podatki, ki jih pomočnik prebere ali vnese, se pošljejo tej namestitvi; zanjo je odgovoren njen upravljavec in velja njegova politika zasebnosti. Vsak klic pomočnika je zate zabeležen v namestitvi.

Omejitve in predloge so privzete vrednosti z viri, ne pravni nasvet. Za lastno kontrolo ostaja odgovoren obrat.
