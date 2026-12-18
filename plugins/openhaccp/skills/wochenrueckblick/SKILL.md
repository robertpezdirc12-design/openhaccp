---
name: wochenrueckblick
description: Tedenski pregled kuhinje OpenHACCP za lastnika: pravočasno opravljene, pozno vnesene, zamujene in preskočene kontrole, odstopanja naprav in ukrepi, alarmi ter prihajajoče obveznosti. Uporabi pri zahtevi za tedenski pregled, Wochenrückblick ali povzetek zadnjih sedmih dni.
---

# Tedenski pregled

Samo branje. Za lastnika in vodjo kuhinje.

## Postopek

1. Obdobje: zadnjih 7 celih dni do včeraj (Europe/Berlin) ali obdobje, ki ga navede oseba.
2. `getRecordCoverage` z `from` in `to`: po predlogi preštej zapadlo, opravljeno, pozno vneseno, zamujeno in preskočeno; ne štej dni zaprtja.
3. `getRecordEntries` z `from`, `to` in `outcome: "deviation"`: odstopanja z napravo, vrednostjo in takojšnjim ukrepom. Pri več kot 50 vnosih nadaljuj z `cursor`.
4. `getRecordEntries` z `from`, `to` in `late: "true"`: pozni vnosi; po osebah jih preštej samo na zahtevo.
5. `getDeviations` s `status: "open"`: kaj je iz tedna še odprto.
6. `getSensorsAlarms`: alarmi v obdobju, odprti najprej.
7. Pri ponavljajočih se odstopanjih naprave: `getRecordSeries` z njenim `equipmentId` in obdobjem za potek.
8. `getStaffDue` z `withinDays: 30`: obveznosti naslednjega meseca.

## Odgovor

- Ena vrstica: »Vnesenih <opravljeno> od <zapadlo> kontrol, od tega <pozno> pozno, <zamujeno> zamujenih in <preskočeno> preskočenih.« Odstotke uporabi le ob ustreznih številkah, brez ocene.
- Posebnosti z dokazi iz odgovorov: naprave s ponovljenimi odstopanji, redno zamujene kontrole in dnevi z več zamudami.
- Odprte točke, ki jih lahko oseba obravnava ta teden.

## Pravila

- Samo številke iz orodij. Ne izmišljaj si vzrokov (»verjetno pokvarjeno«); povej, kaj kažejo podatki, in vprašaj, kaj oseba ve.
- Ne ocenjuj posameznih zaposlenih. Imena navedi samo na zahtevo.
- Naloga ne spreminja podatkov. Če želi oseba ukrepati (zahtevati naknadno kontrolo, zaključiti odstopanje), navedi orodje in jo prej vprašaj.
