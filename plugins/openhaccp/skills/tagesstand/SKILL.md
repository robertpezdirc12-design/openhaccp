---
name: tagesstand
description: Prikaži jutranje stanje kuhinje OpenHACCP: današnje, zapadle in zamujene kontrole, odprta odstopanja, alarme senzorjev, pomanjkljivosti in zapadla dokazila. Uporabi pri vprašanju, kaj je danes na vrsti ali odprto, tudi za Tagesstand in nemški vprašanji Was steht heute an? ali Was ist offen?.
---

# Današnje stanje

Samo branje. Ta naloga ničesar ne spremeni.

## Postopek

1. `getAuthMe`: oseba, vloga in lokacija.
2. `getOverviewCounts`: pregled številk. Vrednost `null` pomeni, da oseba ne sme brati področja: izpusti ga in ne kliči ustreznega orodja.
3. `getChecksToday`: današnje kontrole s `status` (odprto, opravljeno, preskočeno), okni (`windowStart`, `windowEnd`) in omejitvami ter zamujene zadnjih 7 dni. Pri več lokacijah vprašaj za pravo ali podaj `siteId`.
4. `getDeviations` s `status: "open"`: odprta odstopanja, najstarejša najprej.
5. `getSensorsAlarms` s `status: "open"`: odprti alarmi senzorjev.
6. `getFindings` s `status: "open"`: odprte pomanjkljivosti ogledov, zamujene najprej.
7. Samo če `staffDue` ni `null`: `getStaffDue` z `withinDays: 14` za zapadle poučitve IfSG in higična usposabljanja.

## Odgovor

En zaslon, nujno na vrhu:

- **Zdaj:** kontrole, katerih okno poteka ali se izteka, z napravo in uro (Europe/Berlin).
- **Zamujeno:** česar ni več mogoče vnesti znotraj okna. Ne predlagaj vnosa za nazaj; povej, da je v evidenci označeno kot zamujeno.
- **Odprta odstopanja in alarmi:** po ena vrstica, kaj odstopa in od kdaj ter ali manjka naknadna kontrola.
- **Ekipa:** dokazila, ki zapadejo v 14 dneh ali manjkajo.

Na koncu predlagaj, kje začeti, in povej, da je mogoče vrednosti narekovati (veščina `kontrolle-erfassen`).

## Pravila

- Navajaj samo podatke iz orodij. Ne preštevaj ali razvrščaj brez podatkov v odgovorih.
- Opravljeno pomeni, da obstaja vnos. Če ni prijavljenih težav, ne reci »vse je v redu«, temveč »v sistemu ni odprtih odstopanj«.
