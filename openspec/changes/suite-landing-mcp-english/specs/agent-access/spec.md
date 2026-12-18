## ADDED Requirements

### Requirement: Dostop MCP
Sistem MORA (SHALL) pod `POST /mcp` ponuditi strežnik MCP (Streamable HTTP, brez stanja). Njegova orodja MORAJO biti izpeljana iz operacij javnega API; vsak klic orodja MORA potekati kot klic iste poti API s pravicami osebe, ki je povezala pomočnika, z enakim preverjanjem, idempotentnostjo, beleženjem in omejitvami. Prijava, upravljanje žetonov, operaterski API in nalaganje surovih datotek se NE SMEJO pojaviti kot orodja.

#### Scenario: Pravice osebe
- **WHEN** pomočnik z žetonom zaposlene brez pravic za načrt želi spremeniti predlogo
- **THEN** orodje odgovori s 403, natanko kot API

#### Scenario: Brez žetona
- **WHEN** odjemalec pokliče `/mcp` brez žetona
- **THEN** sistem odgovori s 401 in v glavi `WWW-Authenticate` navede naslov metapodatkov OAuth

### Requirement: OAuth in osebni žetoni
Sistem MORA (SHALL) interaktivnim odjemalcem ponuditi OAuth 2.1 z dinamično registracijo in PKCE (`/.well-known/oauth-protected-resource`, `/.well-known/oauth-authorization-server`, `/oauth/register`, `/oauth/authorize`, `/oauth/token`) s stranjo za soglasje pod `/app/verbinden`, prijavljenim osebam pa osebne žetone za kopiranje. Žeton MORA biti shranjen samo kot zgoščena vrednost, imeti datum poteka in največ pravice svoje osebe, po želji manj (samo branje, samo določena področja).

#### Scenario: Povezava Claude
- **WHEN** lastnica poveže Claude z naslovom `/mcp` in privoli na strani za soglasje
- **THEN** Claude prejme žeton, ki velja samo pod `/mcp` in deluje z njenimi pravicami

### Requirement: Stran z nastavitvami pomočnikov
Sistem MORA (SHALL) pod Nastavitve → Pomočniki vsaki osebi pokazati povezane pomočnike in žetone z imenom, pravicami, potekom, zadnjo uporabo in zadnjimi klici (metoda in pot, čas, stanje) ter omogočiti preklic. Preklicani žeton MORA takoj postati neveljaven.

#### Scenario: Preklic
- **WHEN** oseba pod Pomočniki prekliče povezavo
- **THEN** naslednji klic tega pomočnika odgovori s 401

### Requirement: Oznaka vnosov prek pomočnika
Vnos kontrole, ki ga oseba vnese prek povezave s pomočnikom, MORA (SHALL) biti tako označen: ime povezave je v podatkih o vnosu, ki jih zajema veriga kontrolnih vsot. Evidenca, pogled vnosa, PDF za pregled in tabelarični izvozi kažejo »vneseno prek pomočnika (ime povezave)«, evidenco pa je mogoče filtrirati po tem. Izvajalec meritve ostane povezana oseba.

#### Scenario: Vnos prek pomočnika
- **WHEN** oseba prek svoje povezave s pomočnikom »Claude« vnese kontrolo
- **THEN** evidenca pokaže vnos z oznako »vneseno prek pomočnika (Claude)«, filter »Vneseno prek pomočnika« ga najde in preverjanje verige ostane skladno

### Requirement: Produktno nevtralen dostop pomočnikov
Koda strežnika MCP, OAuth in žetonov MORA (SHALL) ostati brez strokovnih izrazov in uvozov izdelka; imena in navodila prihajajo iz datoteke znamke, da jo lahko vsaka aplikacija zbirke prevzame nespremenjeno.

#### Scenario: Prevzem v ogrodje
- **WHEN** nekdo mapo dostopa pomočnikov kopira v drugo aplikacijo
- **THEN** ne potrebuje sprememb razen datoteke znamke
