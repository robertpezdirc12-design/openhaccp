# Povezovanje pomočnikov (MCP)

OpenHACCP ima strežnik MCP na `https://<tvoja-instanca>/mcp` (javna predstavitev: `https://haccp.saas-killer.de/mcp`). Pomočnik UI, kot je Claude, uporablja tvoj račun: vidi in lahko stori natanko to, kar lahko ti, ali manj, če tako določiš. Vsak klic je prikazan pod **Nastavitve → Pomočniki**.

Pomočnik lahko na primer:

- prebere današnje kontrole in njihovo stanje;
- vnese kontrolo in takojšnji ukrep ob prekoračitvi omejitve;
- izpiše odprta odstopanja, prebere evidenco obdobja in poišče vrzeli;
- vidi zapadla dokazila ekipe (poučitev po IfSG, higiensko usposabljanje);
- preveri verigo zgoščenih vrednosti in pridobi PDF za inšpekcijo.

Ne more spreminjati ali brisati vnosov (popravek je nov vnos z razlogom), upravljati računov, vlog ali ključev ali izvajati dejanj, ki zahtevajo drugi faktor. Vnos pomočnika nosi tvoje ime in oznako »Agent: …«, tudi v revizijskem dnevniku. V evidenci, PDF za pregled in tabelaričnih izvozih je označen kot »vneseno prek pomočnika« z imenom povezave. Oznaka je del vnosa, zaščitena z verigo zgoščenih vrednosti, po njej pa lahko filtriraš evidenco.

## Claude Code

```sh
claude mcp add --transport http openhaccp https://<tvoja-instanca>/mcp
```

Ob prvem klicu se odpre brskalnik: prijavi se, izberi »Samo branje« ali »Branje in vnos« ter trajanje veljavnosti, nato **Dovoli**.

## Claude Desktop in claude.ai

Nastavitve → Connectors → **Add custom connector**. Ime: OpenHACCP, URL: `https://<tvoja-instanca>/mcp`. Izberi **Connect**, se prijavi in dovoli dostop. Claude Desktop uporablja isti konektor kot claude.ai.

## Skripte in programi brez OAuth

Pod **Nastavitve → Pomočniki → Žeton za skripte** ustvariš žeton (`ov_pat_…`), ki se prikaže samo enkrat. Pošlji ga v glavi `Authorization: Bearer <žeton>` na `/mcp` ali API (`/api/v1`, opis na `/api/docs`). Omejiš ga lahko na branje in določena področja.

## Prekinitev povezave

Pri posameznem pomočniku izberi **Nastavitve → Pomočniki → Prekini**. Učinek je takojšen: naslednji klic dobi 401. Zaklenjen račun izgubi vse povezane pomočnike.

## Javna predstavitev

Z enim od dveh predstavitvenih računov (lastnik ali zaposleni) lahko povežeš pomočnika in ga preizkusiš. Račun je skupen vsem obiskovalcem: vsak vidi in lahko prekine povezave drugih. Od enajstega žetona naprej se odstrani najstarejši, ponastavitev predstavitve pa odstrani vse žetone. Ne vnašaj resničnih podatkov.
