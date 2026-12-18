## Context

Strežnik MCP OpenHACCP (`src/server/agents/mcp.ts`, `docs/agents.md`) iz vsake operacije API izpelje orodje. Nad 60 operacijami žeton namesto tega dobi tri metaorodja (`search_operations`, `describe_operation`, `call_operation`); s predstavitvenimi podatki lastnik doseže približno 200 operacij, zaposleni pa 95, zato v praksi vse veščine uporabljajo `call_operation`. Strežnik ob `initialize` pošlje lastna navodila. Zgled je vtičnik OpenVerein (`.claude-plugin/marketplace.json`, `plugins/openverein/`): obvezni `club_url` brez privzete vrednosti, `.mcp.json` na `${user_config.club_url}/mcp`, ena veščina z osnovnimi pravili in nemški README z zasebnostjo. Vtičnik VergabeMeister je zgled za naloge: ena naloga na veščino, oštevilčeni koraki z orodji in pravila na koncu.

## Uporabniki in naloge

| Kdo | Naloga | Veščina |
|---|---|---|
| Lastnik, vodja kuhinje, kuhar | Kaj je zjutraj zapadlo, zamujeno in odprto | `tagesstand` |
| Kuhar, lastnik | Izgovoriti meritev in jo vnesti z ukrepom ob odstopanju | `kontrolle-erfassen` |
| Lastnik, vodja kuhinje | Priprava na inšpekcijo: vrzeli, odstopanja in pomanjkljivosti, poučitve, veriga, PDF | `kontrolle-vorbereiten` |
| Lastnik | Tedenske številke in posebnosti | `wochenrueckblick` |
| Novi lastnik | Nastavitev iz paketa: vrsta obrata, naprave, dnevi zaprtja, ekipa | `betrieb-einrichten` |

## Orodja po veščinah (preverjena proti tools/list delujoče predstavitve)

- `openhaccp`: `getAuthMe`, tri metaorodja; primeri `getChecksToday`, `postChecksEntries`, `postChecksEntriesIdCorrections`.
- `tagesstand`: `getAuthMe`, `getOverviewCounts`, `getChecksToday`, `getDeviations`, `getSensorsAlarms`, `getFindings`, `getStaffDue` (samo lastniške vloge; preskoči, če je `getOverviewCounts.staffDue` null).
- `kontrolle-erfassen`: `getChecksToday`, `getChecksTemplatesId`, `postChecksEvaluate`, `postChecksEntries`, `postChecksEntriesIdCorrections`, `getDeviations`; `postChecksDueIdSkip`, `postChecksDueIdPostpone` samo na izrecno zahtevo.
- `kontrolle-vorbereiten`: `getRecordCoverage`, `getDeviations`, `getFindings`, `getStaffDue`, `getHaccpConcept`, `getRecordChainVerify`, `postExportsInspectionPdf`.
- `wochenrueckblick`: `getRecordCoverage`, `getRecordEntries`, `getDeviations`, `getSensorsAlarms`, `getRecordSeries`, `getStaffDue`.
- `betrieb-einrichten`: `getOnboarding`, `getPacks`, `getPacksKey`, `getPlanEquipment`, `getPlanTemplates`, `postPacksKeyInstall`, `postPlanClosedDays`, `postStaff`, `postStaffPersonIdRecords`, `postOnboardingComplete`; `postPlanLimitProfilesKeyVersions` je naveden samo za pojasnilo, da oseba omejitve spremeni sama.

Računu zaposlenega manjkajo `getStaffDue`, `postExportsInspectionPdf` in vsi zapisi `betrieb-einrichten`; veščine to pojasnijo, namesto da bi jih poskušale izvesti.

## Decisions

- **P1 Samo navedene ali senzorske vrednosti.** Pomočnik vnese samo, kar je povezana oseba pravkar izmerila ali opazila. Vrednosti nikoli ne oceni, dopolni ali izmisli, ne označi neomenjene kontrole kot opravljene in ne vnaša za drugega (napačno ime). »Zaključi območje« (`postChecksAreasIdComplete`) je izpuščeno, ker hkrati evidentira vse postavke da/ne v območju.
- **P2 Brez vnosa za nazaj.** `performedAt` je zdaj; strežnik zavrne meritve pomočnika, starejše od ene ure (422 `agent-performed-now`). Zamujeno ostane zamujeno; nobena veščina ne predlaga zapolnitve vrzeli.
- **P3 Ukrep pove oseba.** Ob prekoračitvi veščina vpraša »Kaj si takoj storil?« in ponudi največ predlogine `correctiveActions`.
- **P4 Brez trditev čez podatke.** Nobena veščina ne trdi, da bo obrat opravil nadzor, da je popoln ali skladen. Rezultat verige opiše kot »računsko ujemanje« in opozori, da to ne dokazuje pravilnih meritev.
- **P5 Za zapise je potrebna potrditev.** Nastavitev in vsak zapis zunaj narekovane meritve se najprej pokažeta in izvedeta po jasni potrditvi; POST vsebuje `idempotencyKey`.
- **P6 Namestitev in preklic.** Obvezni `instance_url` brez privzetega naslova; OAuth prek `/mcp`; preklic pod Nastavitve → Pomočniki → Prekini učinkuje ob naslednjem klicu.
- **P7 Jezik.** Tedanja odločitev: besedila veščin v nemščini s tikanjem, opisi v angleščini z nemškimi sprožilnimi izrazi kot v OpenVerein; nemški README z angleškim razdelkom.
- **P8 Preverjanje.** `claude plugin validate --strict` (vtičnik in tržnica) ter vitest, ki zbere imena operacij v narekovajih kode in jih primerja s `tools/list` ter `search_operations` za lastnikov žeton.

## Različica 2

- Vrednotenja po veščinah (`plugins/openhaccp/evals/`, poziv in ocenjevalniki, simulirani odgovori MCP): prekoračitev zahteva ukrep; nejasna vrednost dodatno vprašanje; brez vnosa za nazaj in napovedi uspeha.
- Veščine za dokazila osebja (vnos poučitve IfSG iz dokazila), naknadne kontrole in zaključevanje odstopanj, alarme senzorjev, seznam alergenov in osnutek koncepta HACCP.
- Angleške različice veščin, ko angleško govoreče kuhinje uporabljajo namestitev `.com`.
- Privzeto samo branje: na strani soglasja za pregledne veščine predlagati »Samo branje«.
- Pozivi ali viri MCP na strežniku za iste naloge, da jih konektorji claude.ai dobijo brez vtičnika.
