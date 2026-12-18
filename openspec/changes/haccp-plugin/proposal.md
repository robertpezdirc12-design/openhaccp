## Why

OpenHACCP ima oddaljeni strežnik MCP (D16), vendar povezani pomočnik prejme le dolg seznam operacij API. Lastnik kuhinje ali kuhar se ne želi učiti imen operacij, temveč vprašati »Kaj je danes na vrsti?«, povedati »Hladilnik 1 ima 4 stopinje« ali »Inšpektor pride v četrtek«. Odločitev D17 v javni repozitorij doda vtičnik Claude za OpenHACCP po zgledu OpenVerein, tako da Claude Code v dveh ukazih poveže namestitev in pozna naloge ter pravila za evidenco varnosti živil.

## What Changes

- `.claude-plugin/marketplace.json` v korenu repozitorija z enim vtičnikom `openhaccp`.
- `plugins/openhaccp/` različice 0.1.0: manifest z oddaljenim strežnikom `<instance_url>/mcp` (obvezna možnost brez privzete vrednosti, OAuth, brez žetona v datoteki), ikona, README v nemščini z angleškim delom (namestitev, veščine, preklic, zasebnost).
- Šest veščin: `openhaccp` (osnovna pravila in iskanje orodij), `tagesstand`, `kontrolle-erfassen`, `kontrolle-vorbereiten`, `wochenrueckblick`, `betrieb-einrichten`.
- `tests/agents/plugin.test.ts`: ne uspe, če veščina navede orodje, ki ga strežnikov seznam za lastnika ne vsebuje.
- Razdelek »Claude-Plugin« v korenskem README.

Brez sprememb strežniške kode, novih osebnih podatkov, dovoljenj ali revizijskih dogodkov: vsak klic orodja že uporablja API in pravice povezane osebe ter se zabeleži pod Nastavitve → Pomočniki. Vpliv na GDPR se glede na strežnik MCP ne poveča; vtičnik ničesar ne shranjuje.

Ni vključeno v to spremembo:

- **Vrednotenja** (`claude plugin eval` s simuliranimi odgovori MCP): potrebujejo simulacijo strežniških odgovorov in so predvidena za različico 2.
- **Veščine za dokazila osebja, alergene, koncept HACCP in senzorje:** pet zgornjih nalog lastniki in osebje opravljajo tedensko; preostalo sledi po potrebi uporabnikov.
- **Angleška besedila veščin:** pomočnik odgovarja v jeziku uporabnika; po tedanji odločitvi navodila ostanejo nemška kot izdelek.
