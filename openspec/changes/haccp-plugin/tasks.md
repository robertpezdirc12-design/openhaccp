## 1. Specifikacija

- [x] 1.1 Predlog, zasnova (naloge, orodja po veščinah, pravila P1 do P8, različica 2) in delta specifikacija `claude-plugin-skills`; `openspec validate --all --strict` uspe

## 2. Vtičnik 0.1.0

- [x] 2.1 `.claude-plugin/marketplace.json`, `plugins/openhaccp/.claude-plugin/plugin.json` z obvezno možnostjo `instance_url`, `.mcp.json` z `${user_config.instance_url}/mcp`, ikona
- [x] 2.2 Veščine `openhaccp`, `tagesstand`, `kontrolle-erfassen`, `kontrolle-vorbereiten`, `wochenrueckblick`, `betrieb-einrichten`
- [x] 2.3 README vtičnika v nemščini z angleškim razdelkom (namestitev, veščine, preklic, zasebnost)

## 3. Preverjanja in dokumentacija

- [x] 3.1 `claude plugin validate --strict` za vtičnik in tržnico
- [x] 3.2 `tests/agents/plugin.test.ts`: vsako orodje, ki ga navede veščina, je na seznamu strežnika za lastnika
- [x] 3.3 Razdelek »Claude-Plugin« v korenskem README
